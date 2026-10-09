'use client';

/**
 * One runner per <CodeRunner> (or per workspace): compile → run frame → console.
 * State the UI renders lives in a small Zustand store; frame windows, the
 * hot-reload delta and pending waits are plain fields (doc 13 §1–3).
 *
 * Frames: every full run gets a fresh frame (clean app state). A frame first
 * preloads the SDK + Flutter framework (~90 MB of DDC JS, no user code) and only
 * then says `ready`. To hide that cost, a frame can be loaded ahead of time:
 *   - prewarm(): the first frame, before the first Run;
 *   - a spare: after an app starts, one hidden frame waits for the next Run
 *     (desktop-class devices only: it doubles frame memory).
 * Frames are rendered as a list ordered by generation, so promoting the spare
 * only removes the older iframe; nothing moves in the DOM (moving reloads it).
 */

import { createStore, type StoreApi } from 'zustand/vanilla';
import { codeApi, type CodeApiError, type CompileResult } from '@/lib/code/api';
import { translateError, type Translation } from '@/lib/code/errors';
import { readFrameMessage, sendToFrame } from '@/lib/code/frame-protocol';
import { isFlutterSource } from '@/lib/code/mode';
import {
  parseResultLine,
  type CheckCase,
  type CheckOutcome,
} from '@/lib/code/check-result';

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
  /** Generation of the visible frame (0 = none yet). */
  frameGen: number;
  /** Generation of a hidden, preloading frame kept for the next Run, if any. */
  spareGen: number | null;
  /** Code has been sent to a frame at least once (the phone stops showing "Press Run"). */
  hasRun: boolean;
  /** A run is still alive in the visible frame, so a save can hot-reload into it. */
  appAlive: boolean;
  /** A Check is in progress (compiling, starting or running its checks). */
  checking: boolean;
  logs: LogLine[];
};

// A frame says ready after preloading the SDK + framework (~12 MB gzipped): allow slow links.
const READY_TIMEOUT_MS = 120_000;
const SLOW_START_MS = 15_000;
const RELOAD_TIMEOUT_MS = 15_000;
const MAX_LOG_LINES = 500;
const MAX_LOG_CHARS = 50_000;
// Load the spare only after this long without a run or hot reload: parsing it
// competes with the running app (same-site frames can share a renderer), and hot
// reload is the main editing loop, so it must never overlap with that.
const SPARE_IDLE_MS = 15_000;
// A Check run: compile + start + every check (5 s each, harness-enforced).
const CHECK_TIMEOUT_MS = 60_000;

let nextLogId = 1;

type NavigatorExtras = Navigator & {
  connection?: { saveData?: boolean };
  deviceMemory?: number;
};

function saveData(): boolean {
  return Boolean((navigator as NavigatorExtras).connection?.saveData);
}

/** A second (spare) frame doubles frame memory: only on desktop-class devices. */
function spareAllowed(): boolean {
  if (saveData()) return false;
  const memory = (navigator as NavigatorExtras).deviceMemory;
  return (
    window.matchMedia('(min-width: 1024px)').matches &&
    (memory === undefined || memory >= 4)
  );
}

export class Runner {
  readonly store: StoreApi<RunnerState>;
  private windows = new Map<number, Window>();
  private readyGens = new Set<number>();
  /** Frames that preloaded but never received code: usable for the next Run as they are. */
  private freshGens = new Set<number>();
  private lastGen = 0;
  private deltaDill: string | null = null;
  private waiters: { gen: number; resolve: () => void }[] = [];
  private reloadWaiter: (() => void) | null = null;
  private slowTimer: ReturnType<typeof setTimeout> | null = null;
  private runToken = 0;
  private spareTimer: ReturnType<typeof setTimeout> | null = null;
  /** Lines for stdin.readLineSync() (the Input box); null = none. */
  private stdin: string | null = null;
  /** The running Check, if any: its nonce, collected cases and resolver. */
  private pendingCheck: {
    nonce: string;
    cases: CheckCase[];
    resolve: (o: CheckOutcome) => void;
  } | null = null;
  /** Output collected for a Predict run. */
  private capture: string[] | null = null;

  constructor() {
    this.store = createStore<RunnerState>(() => ({
      status: 'idle',
      mode: 'flutter',
      frameGen: 0,
      spareGen: null,
      hasRun: false,
      appAlive: false,
      checking: false,
      logs: [],
    }));
  }

  private set(partial: Partial<RunnerState>) {
    this.store.setState(partial);
  }

  private newFrameGen(): number {
    this.lastGen += 1;
    this.freshGens.add(this.lastGen);
    return this.lastGen;
  }

  /**
   * Load the first frame before the first Run, so the SDK is parsed while the
   * learner reads or types. Never runs code. Skipped under Save-Data.
   */
  prewarm() {
    if (this.store.getState().frameGen !== 0 || saveData()) return;
    this.set({ frameGen: this.newFrameGen() });
  }

  log(kind: LogKind, raw: string) {
    // The frame already caps output; this also bounds anything else we display,
    // and translation only scans the start of a message.
    const text =
      raw.length > MAX_LOG_CHARS ? `${raw.slice(0, MAX_LOG_CHARS)}…` : raw;
    const translation =
      kind === 'stdout' || kind === 'system'
        ? null
        : translateError(text.slice(0, 2000));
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

  /**
   * Called by <RunFrame>'s ref for frame `gen`. React also calls refs with null
   * then the element on re-renders, so a null only forgets the window: whether
   * that frame is ready/unused stays known (generations are never reused).
   */
  attachFrame(gen: number, win: Window | null) {
    if (win) this.windows.set(gen, win);
    else this.windows.delete(gen);
  }

  private get activeWindow(): Window | null {
    return this.windows.get(this.store.getState().frameGen) ?? null;
  }

  /** window 'message' listener, registered by <RunFrame>. */
  onMessage = (event: MessageEvent) => {
    let gen = -1;
    for (const [g, w] of this.windows) if (event.source === w) gen = g;
    if (gen === -1) return;
    const msg = readFrameMessage(event, this.windows.get(gen));
    if (!msg) return;

    if (msg.type === 'ready') {
      this.readyGens.add(gen);
      this.waiters.filter((w) => w.gen === gen).forEach((w) => w.resolve());
      this.waiters = this.waiters.filter((w) => w.gen !== gen);
      return;
    }
    // Everything else only matters from the visible frame.
    if (gen !== this.store.getState().frameGen) return;
    switch (msg.type) {
      case 'started':
        this.clearSlowTimer();
        this.set({ status: 'running', appAlive: true });
        this.scheduleSpare();
        return;
      case 'reloaded':
        this.reloadWaiter?.();
        return;
      case 'stdout':
        this.onStdout(msg.message);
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

  /** Program output; harness result lines (Checks) are consumed, not shown. */
  private onStdout(text: string) {
    const shown: string[] = [];
    for (const line of text.split('\n')) {
      const check = this.pendingCheck;
      const result = check ? parseResultLine(line, check.nonce) : null;
      if (!check || !result) {
        shown.push(line);
        continue;
      }
      if (result.type === 'case') check.cases.push(result.case);
      else {
        this.pendingCheck = null;
        check.resolve({
          kind: 'done',
          passed: result.passed,
          total: result.total,
          cases: check.cases,
          errors: result.errors,
        });
      }
    }
    if (shown.length === 0) return;
    this.capture?.push(...shown);
    this.log('stdout', shown.join('\n'));
  }

  setStdin(stdin: string | null) {
    this.stdin = stdin;
  }

  /** (Re)start the idle countdown for loading a spare frame. */
  private scheduleSpare() {
    this.cancelSpare();
    if (this.store.getState().spareGen !== null || !spareAllowed()) return;
    this.spareTimer = setTimeout(() => {
      this.spareTimer = null;
      if (this.store.getState().spareGen === null)
        this.set({ spareGen: this.newFrameGen() });
    }, SPARE_IDLE_MS);
  }

  private cancelSpare() {
    if (this.spareTimer) clearTimeout(this.spareTimer);
    this.spareTimer = null;
  }

  private clearSlowTimer() {
    if (this.slowTimer) clearTimeout(this.slowTimer);
    this.slowTimer = null;
  }

  private waitForReady(gen: number): Promise<boolean> {
    if (this.readyGens.has(gen)) return Promise.resolve(true);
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
    this.cancelSpare();
    this.set({ status: 'compiling', logs: [] });

    const res = await codeApi.compile(code, this.stdin);
    if (token !== this.runToken) return;
    if (!res.ok) return this.reportApiError(res);

    await this.start(code, res.data, token);
  }

  private checkSeq = 0;

  /**
   * Check: the student's code + hidden checks, compiled by the server, run in
   * a fresh frame. Resolves when the harness reports, or on error/timeout.
   * `checking` is true meanwhile (a newer Check keeps it true).
   */
  async check(code: string, exerciseId: string): Promise<CheckOutcome> {
    const seq = ++this.checkSeq;
    this.set({ checking: true });
    try {
      return await this.runCheck(code, exerciseId);
    } finally {
      if (seq === this.checkSeq) this.set({ checking: false });
    }
  }

  private async runCheck(
    code: string,
    exerciseId: string
  ): Promise<CheckOutcome> {
    const token = ++this.runToken;
    this.clearSlowTimer();
    this.cancelSpare();
    this.cancelPendingCheck();
    this.set({ status: 'compiling', logs: [] });

    const res = await codeApi.check(exerciseId, code);
    if (token !== this.runToken) return { kind: 'cancelled' };
    if (!res.ok) {
      this.reportApiError(res);
      return res.error === 'compile'
        ? {
            kind: 'compile',
            message: res.message,
            inChecks: Boolean(res.inChecks),
          }
        : { kind: 'error', message: res.message };
    }

    const outcome = new Promise<CheckOutcome>((resolve) => {
      const t = setTimeout(() => {
        if (this.pendingCheck?.nonce !== res.data.nonce) return;
        this.pendingCheck = null;
        resolve({ kind: 'timeout' });
      }, CHECK_TIMEOUT_MS);
      this.pendingCheck = {
        nonce: res.data.nonce,
        cases: [],
        resolve: (o) => {
          clearTimeout(t);
          resolve(o);
        },
      };
    });
    await this.start(
      code,
      { result: res.data.result, deltaDill: null },
      token,
      res.data.isFlutter
    );
    if (this.store.getState().status === 'error' && this.pendingCheck) {
      // The frame never loaded; start() already logged why.
      this.cancelPendingCheck();
      return { kind: 'error', message: "The preview didn't load." };
    }
    return outcome;
  }

  private cancelPendingCheck() {
    const c = this.pendingCheck;
    this.pendingCheck = null;
    c?.resolve({ kind: 'cancelled' });
  }

  /**
   * Predict: run code the student has already read and collect what it
   * prints (console programs only), for comparison with their prediction.
   */
  async runAndCollect(code: string, settleMs = 1200): Promise<string | null> {
    this.capture = [];
    await this.run(code);
    const started = await new Promise<boolean>((resolve) => {
      const unsub = this.store.subscribe((s) => {
        if (s.status === 'running' || s.status === 'error') {
          unsub();
          resolve(s.status === 'running');
        }
      });
      const s = this.store.getState();
      if (s.status === 'running' || s.status === 'error') {
        unsub();
        resolve(s.status === 'running');
      }
    });
    if (started) await new Promise((r) => setTimeout(r, settleMs));
    const out = this.capture;
    this.capture = null;
    return started ? (out ?? []).join('\n') : null;
  }

  /** Pick the frame for a full run: an unused visible frame, else the spare, else a new one. */
  private frameForRun(): { frameGen: number; spareGen: number | null } {
    const s = this.store.getState();
    if (s.frameGen !== 0 && this.freshGens.has(s.frameGen))
      return { frameGen: s.frameGen, spareGen: s.spareGen };
    if (s.spareGen !== null && this.freshGens.has(s.spareGen))
      return { frameGen: s.spareGen, spareGen: null };
    return { frameGen: this.newFrameGen(), spareGen: s.spareGen };
  }

  private async start(
    code: string,
    compiled: CompileResult,
    token: number,
    isFlutter = isFlutterSource(code)
  ) {
    this.deltaDill = compiled.deltaDill;
    const { frameGen: gen, spareGen } = this.frameForRun();
    this.freshGens.delete(gen); // it's about to receive code
    this.set({
      status: 'starting',
      mode: isFlutter ? 'flutter' : 'dart',
      frameGen: gen,
      spareGen,
      hasRun: true,
      appAlive: false,
    });

    this.clearSlowTimer();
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

    if (!(await this.waitForReady(gen))) {
      if (token !== this.runToken) return;
      this.log(
        'system',
        "The preview didn't load. Check your connection and press Run again."
      );
      return this.set({ status: 'error' });
    }
    const win = this.windows.get(gen);
    if (token !== this.runToken || !win) return;
    sendToFrame(win, { command: 'execute', js: compiled.result, isFlutter });
  }

  /**
   * Hot reload (save while running): keeps app state. Falls back to a full run
   * when nothing is running, in Dart-only mode, or when the code switched modes.
   */
  async reload(code: string) {
    const s = this.store.getState();
    const isFlutter = isFlutterSource(code);
    if (!s.appAlive || !this.deltaDill || s.mode !== 'flutter' || !isFlutter) {
      return this.run(code);
    }
    const token = ++this.runToken;
    this.cancelSpare();
    this.set({ status: 'reloading' });
    const res = await codeApi.reload(code, this.deltaDill, this.stdin);
    if (token !== this.runToken) return;
    if (!res.ok) {
      // The phone keeps the last good app; only the console shows the error.
      if (res.error === 'compile') this.log('compile', res.message);
      else this.log('system', res.message);
      return this.set({ status: 'error' });
    }
    const win = this.activeWindow;
    if (!win) return this.run(code);

    const reloaded = new Promise<boolean>((resolve) => {
      const t = setTimeout(() => resolve(false), RELOAD_TIMEOUT_MS);
      this.reloadWaiter = () => {
        clearTimeout(t);
        resolve(true);
      };
    });
    sendToFrame(win, { command: 'executeReload', js: res.data.result });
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
    this.scheduleSpare();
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
    this.cancelSpare();
    this.cancelPendingCheck();
  }
}
