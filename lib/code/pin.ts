import pin from '@/services/compile/pin.json';

/** The compiler pin (ADR-003). Part of every compile-cache key. */
export const COMPILE_PIN = pin;
export const COMPILER_VERSION = `${pin.dartpadCommit}+flutter-${pin.flutterVersion}`;
