'use client';

/**
 * One runner per <CodeRunner> (or per workspace): compile → run frame → console.
 * State the UI renders lives in a small Zustand store; the frame window, the
 * hot-reload delta and the pending waits are plain fields (doc 13 §1–3).
 */

import { createStore, type StoreApi } from 'zustand/vanilla';
import { codeApi, type CodeApiError, type CompileResult } from '@/lib/code/api';
import { translateError, type Translation } from '@/lib/code/errors';
import { readFrameMessage, sendToFrame } from '@/lib/code/frame-protocol';
import { isFlutterSource } from '@/lib/code/mode';

export type RunStatus =
  'idle' | 'compiling' | 'starting' | 'running' | 'reloading' | 'error';
export type LogKind = 'stdout' | 'stderr' | 'jserr' | 'compile' | 'system';
export type LogLine = {
  id: number;
  kind: LogKind;
  text: string;
  translation: Translation | null;
};

export type RunnerState = {
  status: RunStatus;
  mode: 'flutter' | 'dart';
  /** The frame is created lazily, on the first Run (doc 05 perf budget; shared code never auto-runs). */
  frameMounted: boolean;
  /** Bumped on every full run: the iframe is recreated for a clean start. */
  frameGen: number;
  /** A previous run is still alive in the frame, so a save can hot-reload into it. */
  appAlive: boolean;
  logs: LogLine[];
};

const READY_TIMEOUT_MS = 20_000;
const SLOW_START_MS = 15_000;
const RELOAD_TIMEOUT_MS = 15_000;
const MAX_LOG_LINES = 500;

let nextLogId = 1;

export class Runner {
  readonly store: StoreApi<RunnerState>;
  private frameWindow: Window | null = null;
  private deltaDill: string | null = null;
  private readyGen = -1;
  private waiters: { gen: number; resolve: () => void }[] = [];
  private reloadWaiter: (() => void) | null = null;
  private slowTimer: ReturnType<typeof setTimeout> | null = null;
  private runToken = 0;

  constructor(private readonly opts: { snippetSlug?: string } = {}) {
    this.store = createStore<RunnerState>(() => ({
      status: 'idle',
      mode: 'flutter',
      frameMounted: false,
      frameGen: 0,
      appAlive: false,
      logs: [],
    }));
  }

  private set(partial: Partial<RunnerState>) {
    this.store.setState(partial);
  }

  log(kind: LogKind, text: string) {
    const translation =
      kind === 'stdout' || kind === 'system' ? null : translateError(text);
    const logs = [
      ...this.store.getState().logs,
      { id: nextLogId++, kind, text, translation },
    ];
    this.set({
      logs: logs.length > MAX_LOG_LINES ? logs.slice(-MAX_LOG_LINES) : logs,
    });
  }

  clearConsole() {
    this.set({ logs: [] });
  }

  /** Called by <RunFrame> whenever its iframe element changes. */
  attachFrame(win: Window | null) {
    this.frameWindow = win;
  }

  /** window 'message' listener, registered by <RunFrame>. */
  onMessage = (event: MessageEvent) => {
    const msg = readFrameMessage(event, this.frameWindow);
    if (!msg) return;
    const gen = this.store.getState().frameGen;
    switch (msg.type) {
      case 'ready':
        this.readyGen = gen;
        this.waiters.filter((w) => w.gen === gen).forEach((w) => w.resolve());
        this.waiters = this.waiters.filter((w) => w.gen !== gen);
        return;
      case 'started':
        this.clearSlowTimer();
        this.set({ status: 'running', appAlive: true });
        return;
      case 'reloaded':
        this.reloadWaiter?.();
        return;
      case 'stdout':
        this.log('stdout', msg.message);
        return;
      case 'stderr':
      case 'jserr':
        this.log(msg.type, msg.message);
        if (this.store.getState().status === 'starting') {
          this.clearSlowTimer();
          this.set({ status: 'error' });
        }
        return;
    }
  };

  private clearSlowTimer() {
    if (this.slowTimer) clearTimeout(this.slowTimer);
    this.slowTimer = null;
  }

  private waitForReady(gen: number): Promise<boolean> {
    if (this.readyGen === gen) return Promise.resolve(true);
    return new Promise((resolve) => {
      const t = setTimeout(() => resolve(false), READY_TIMEOUT_MS);
      this.waiters.push({
        gen,
        resolve: () => {
          clearTimeout(t);
          resolve(true);
        },
      });
    });
  }

  private reportApiError(err: CodeApiError) {
    if (err.error === 'compile') this.log('compile', err.message);
    else this.log('system', err.message);
    this.set({ status: 'error' });
  }

  /** Full compile and a fresh start (Run / Restart). */
  async run(code: string) {
    const token = ++this.runToken;
    this.clearSlowTimer();
    this.set({ status: 'compiling', logs: [] });

    const res = this.opts.snippetSlug
      ? await codeApi.compileSnippet(this.opts.snippetSlug)
      : await codeApi.compile(code);
    if (token !== this.runToken) return;
    if (!res.ok) return this.reportApiError(res);

    await this.start(code, res.data, token);
  }

  private async start(code: string, compiled: CompileResult, token: number) {
    const isFlutter = isFlutterSource(code);
    this.deltaDill = compiled.deltaDill;
    const gen = this.store.getState().frameGen + 1;
    this.set({
      status: 'starting',
      mode: isFlutter ? 'flutter' : 'dart',
      frameMounted: true,
      frameGen: gen,
      appAlive: false,
    });

    if (!(await this.waitForReady(gen))) {
      if (token !== this.runToken) return;
      this.log(
        'system',
        "The preview didn't load. Check your connection and press Run again."
      );
      return this.set({ status: 'error' });
    }
    if (token !== this.runToken || !this.frameWindow) return;
    sendToFrame(this.frameWindow, {
      command: 'execute',
      js: compiled.result,
      isFlutter,
    });
    this.slowTimer = setTimeout(() => {
      if (
        token === this.runToken &&
        this.store.getState().status === 'starting'
      )
        this.log(
          'system',
          'Still starting… The first run downloads the Flutter engine, which can take a while on a slow connection.'
        );
    }, SLOW_START_MS);
  }

  /**
   * Hot reload (save while running): keeps app state. Falls back to a full run
   * when nothing is running, in Dart-only mode, or when the code switched modes.
   */
  async reload(code: string) {
    const s = this.store.getState();
    const isFlutter = isFlutterSource(code);
    if (
      !s.appAlive ||
      !this.deltaDill ||
      s.mode !== 'flutter' ||
      !isFlutter ||
      this.opts.snippetSlug
    ) {
      return this.run(code);
    }
    const token = ++this.runToken;
    this.set({ status: 'reloading' });
    const res = await codeApi.reload(code, this.deltaDill);
    if (token !== this.runToken) return;
    if (!res.ok) {
      // The phone keeps the last good app; only the console shows the error.
      if (res.error === 'compile') this.log('compile', res.message);
      else this.log('system', res.message);
      return this.set({ status: 'error' });
    }
    if (!this.frameWindow) return this.run(code);

    const reloaded = new Promise<boolean>((resolve) => {
      const t = setTimeout(() => resolve(false), RELOAD_TIMEOUT_MS);
      this.reloadWaiter = () => {
        clearTimeout(t);
        resolve(true);
      };
    });
    sendToFrame(this.frameWindow, {
      command: 'executeReload',
      js: res.data.result,
    });
    const ok = await reloaded;
    this.reloadWaiter = null;
    if (token !== this.runToken) return;
    if (!ok) {
      this.log(
        'system',
        "Hot reload didn't finish. Press Restart for a clean start."
      );
      return this.set({ status: 'error' });
    }
    this.deltaDill = res.data.deltaDill ?? this.deltaDill;
    this.set({ status: 'running' });
  }

  restart(code: string) {
    return this.run(code);
  }

  /**
   * Stops timers. Deliberately does not cancel in-flight runs: React Strict Mode
   * runs effect cleanup once on a still-mounted component (dev), and a click can
   * land before it. Work that finishes after a real unmount only updates this
   * runner's own store, which nothing renders any more.
   */
  dispose() {
    this.clearSlowTimer();
  }
}
