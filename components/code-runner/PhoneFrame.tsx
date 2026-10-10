'use client';

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  BatteryFull,
  Play,
  RotateCw,
  Signal,
  Terminal,
  Wifi,
} from 'lucide-react';
import { useRunnerState } from './hooks';
import { RunFrame } from './RunFrame';
import type { Runner } from './runner';

/** Doc 05 phone simulator: logical sizes, rotate, zoom, Android-style chrome. */
const DEVICES = {
  small: { label: 'Small phone (360)', w: 360, h: 780 },
  regular: { label: 'Phone (390)', w: 390, h: 844 },
  large: { label: 'Large phone (430)', w: 430, h: 932 },
} as const;
type DeviceId = keyof typeof DEVICES;
type Zoom = 'fit' | '0.5' | '0.75' | '1';

const BEZEL = 10; // flat frame around the screen
const BORDER = 2;
const STATUS_BAR = 24;
const NAV_BAR = 20;

function Clock() {
  const [now, setNow] = useState('');
  useEffect(() => {
    const tick = () =>
      setNow(
        new Date().toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
          hour12: false,
        })
      );
    tick();
    const t = setInterval(tick, 30_000);
    return () => clearInterval(t);
  }, []);
  return <span suppressHydrationWarning>{now}</span>;
}

export function PhoneFrame({
  runner,
  showControls = true,
  className = '',
}: {
  runner: Runner;
  showControls?: boolean;
  className?: string;
}) {
  const hasRun = useRunnerState(runner, (s) => s.hasRun);
  const mode = useRunnerState(runner, (s) => s.mode);
  const status = useRunnerState(runner, (s) => s.status);

  const [device, setDevice] = useState<DeviceId>('regular');
  const [landscape, setLandscape] = useState(false);
  const [zoom, setZoom] = useState<Zoom>('fit');
  const stage = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState({ w: 0, h: 0 });

  useLayoutEffect(() => {
    const el = stage.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) =>
      setBox({ w: e.contentRect.width, h: e.contentRect.height })
    );
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const d = DEVICES[device];
  const screenW = landscape ? d.h : d.w;
  const screenH = landscape ? d.w : d.h;
  const outerW = screenW + 2 * (BEZEL + BORDER);
  const outerH = screenH + STATUS_BAR + NAV_BAR + 2 * (BEZEL + BORDER);
  const fit =
    box.w && box.h
      ? Math.min(1, (box.w - 16) / outerW, (box.h - 16) / outerH)
      : 0.5;
  const scale = zoom === 'fit' ? Math.max(0.2, fit) : Number(zoom);
  const indicator =
    status === 'compiling'
      ? 'Compiling…'
      : status === 'reloading'
        ? 'Reloading…'
        : status === 'starting'
          ? 'Starting…'
          : '';

  const dartOnly = hasRun && mode === 'dart';

  return (
    <section
      aria-label="Phone preview"
      className={`flex min-h-0 flex-col ${className}`}
    >
      {showControls && !dartOnly && (
        <div className="flex h-11 shrink-0 items-center gap-1 border-b border-border px-2">
          <select
            value={device}
            onChange={(e) => setDevice(e.target.value as DeviceId)}
            aria-label="Device size"
            className="h-9 border border-border bg-surface px-2 font-mono text-xs text-text focus-visible:outline-2 focus-visible:outline-cyan"
          >
            {Object.entries(DEVICES).map(([id, v]) => (
              <option key={id} value={id}>
                {v.label}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => setLandscape((l) => !l)}
            aria-pressed={landscape}
            aria-label="Rotate phone"
            title="Rotate"
            className="flex h-11 w-11 items-center justify-center text-muted hover:text-text focus-visible:outline-2 focus-visible:outline-cyan"
          >
            <RotateCw className="h-4 w-4" aria-hidden />
          </button>
          <select
            value={zoom}
            onChange={(e) => setZoom(e.target.value as Zoom)}
            aria-label="Zoom"
            className="ml-auto h-9 border border-border bg-surface px-2 font-mono text-xs text-text focus-visible:outline-2 focus-visible:outline-cyan"
          >
            <option value="fit">Fit</option>
            <option value="0.5">50%</option>
            <option value="0.75">75%</option>
            <option value="1">100%</option>
          </select>
        </div>
      )}

      {/* In Dart-only mode the stage is hidden but stays mounted: the same frame runs the program. */}
      <div
        ref={stage}
        className={`relative min-h-0 flex-1 overflow-auto bg-[radial-gradient(ellipse_at_50%_45%,color-mix(in_oklab,var(--color-ember)_10%,transparent),transparent_70%)] ${dartOnly ? 'hidden' : ''}`}
      >
        <div className="flex min-h-full min-w-full items-center justify-center p-2">
          <div
            style={{ width: outerW * scale, height: outerH * scale }}
            className="shrink-0"
          >
            <div
              style={{
                width: outerW,
                height: outerH,
                transform: `scale(${scale})`,
                transformOrigin: 'top left',
              }}
              className="flex flex-col overflow-hidden rounded-[44px] border border-text bg-black p-[10px] shadow-[0_30px_80px_-20px_rgb(0_0_0/0.8)]"
            >
              <div className="flex flex-1 flex-col overflow-hidden rounded-[34px] bg-white">
                {/* Status bar: clock · punch-hole · signal/wifi/battery, plus the build indicator */}
                <div
                  style={{ height: STATUS_BAR }}
                  className="relative flex shrink-0 items-center justify-between bg-[#111] px-5 font-mono text-[11px] text-white"
                >
                  <Clock />
                  <span
                    aria-hidden
                    className="absolute left-1/2 top-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-black ring-1 ring-white/20"
                  />
                  <span className="flex items-center gap-1">
                    {indicator && (
                      <span className="mr-1 animate-pulse text-[10px] text-amber motion-reduce:animate-none">
                        {indicator}
                      </span>
                    )}
                    <Signal className="h-3 w-3" aria-hidden />
                    <Wifi className="h-3 w-3" aria-hidden />
                    <BatteryFull className="h-3 w-3" aria-hidden />
                  </span>
                </div>
                <div className="relative min-h-0 flex-1 bg-white">
                  <RunFrame runner={runner} />
                  {!hasRun && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-surface p-6 text-center">
                      {status === 'compiling' ? (
                        <div className="h-24 w-24 animate-pulse border border-border bg-elevated motion-reduce:animate-none" />
                      ) : (
                        <>
                          <Play className="h-8 w-8 text-cyan" aria-hidden />
                          <p className="text-sm font-bold text-text">
                            Press Run to start the app
                          </p>
                        </>
                      )}
                    </div>
                  )}
                </div>
                {/* Gesture nav pill */}
                <div
                  style={{ height: NAV_BAR }}
                  className="flex shrink-0 items-center justify-center bg-[#111]"
                >
                  <span
                    aria-hidden
                    className="h-1 w-24 rounded-full bg-white/70"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {dartOnly && (
        <div className="flex flex-1 flex-col items-center justify-center gap-2 p-6 text-center">
          <Terminal className="h-8 w-8 text-cyan" aria-hidden />
          <p className="text-sm font-bold">Console program</p>
          <p className="max-w-xs text-xs text-muted">
            This code doesn&apos;t import Flutter, so it runs as a Dart program.
            Its output is in the console.
          </p>
        </div>
      )}
    </section>
  );
}
