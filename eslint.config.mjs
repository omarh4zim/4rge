import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Archived v1 one-off scripts, kept as-is for reference.
    "scripts/_v1-archive/**",
    // Vendored, unmodified third-party JS (docs/THIRD_PARTY.md) and build output.
    "spikes/r0-compile/frame/require.js",
    "spikes/r0-compile/frame/flutter.js",
    "run-frame/src/require.js",
    "run-frame/src/flutter.js",
    "run-frame/.vercel/**",
    "run-frame/.cache/**",
  ]),
]);

export default eslintConfig;
