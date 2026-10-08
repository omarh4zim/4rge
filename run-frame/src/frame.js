// Copyright (c) 2023, the Dart project authors.  Please see the AUTHORS file
// for details. All rights reserved. Use of this source code is governed by a
// BSD-style license that can be found in the LICENSE-DARTPAD.txt file.
//
// 4RGE run frame. Ported from dart-lang/dart-pad@8f0ff6e pkgs/dartpad_ui/web/frame.js
// plus the JS decoration from pkgs/dartpad_ui/lib/app/execution/view_factory/frame.dart.
// Changes from upstream (marked "4RGE"):
//  - messages are accepted only from the app origins baked in at build time (config.js),
//    and posted only to the parent's (checked) origin instead of '*';
//  - the frame decorates the compiled module itself (artifacts URL, CanvasKit URL from config),
//    so the parent sends only the compiler output plus an isFlutter flag;
//  - Dart-only programs (no Flutter import) load only the Dart SDK, like upstream's non-Flutter path.

var CONFIG = self.RUN_FRAME_CONFIG;
// 4RGE: the app origin we talk to. The parent names itself in the URL (?parent=<origin>);
// we use it only if it is on the build-time allowlist, and every incoming message must
// also come from exactly that origin.
var parentOrigin = frameGuard.pickParentOrigin(
  location.search,
  CONFIG.parentOrigins
);

function post(msg) {
  if (parentOrigin) parent.postMessage(msg, parentOrigin);
}

// 4RGE: program output is batched (one message per ~100 ms) and capped, so a
// `for (;;) print(i)` can't flood the app with messages. Errors go out at once.
var MAX_OUTPUT_LINES = 5000;
var MAX_LINE_CHARS = 2000;
var output = { lines: [], count: 0, stopped: false, timer: null };

function flushOutput() {
  if (output.timer) clearTimeout(output.timer);
  output.timer = null;
  if (output.lines.length === 0) return;
  post({ sender: 'frame', type: 'stdout', message: output.lines.join('\n') });
  output.lines = [];
}

function emit(type, message) {
  if (output.stopped) return;
  var text = String(message);
  if (text.length > MAX_LINE_CHARS) text = text.slice(0, MAX_LINE_CHARS) + '…';
  if (type !== 'stdout') {
    flushOutput();
    post({ sender: 'frame', type: type, message: text });
    return;
  }
  if (++output.count > MAX_OUTPUT_LINES) {
    output.stopped = true;
    flushOutput();
    post({
      sender: 'frame',
      type: 'stderr',
      message:
        'Output stopped after ' +
        MAX_OUTPUT_LINES +
        ' lines. Is there a loop that never ends?',
    });
    return;
  }
  output.lines.push(text);
  if (!output.timer) output.timer = setTimeout(flushOutput, 100);
}

function messageHandler(e) {
  // 4RGE: opaque origin + direct parent + allowlisted app origin (guard.js).
  if (!parentOrigin || !frameGuard.isAllowedMessage(e, window, [parentOrigin]))
    return;
  var obj = e.data || {};
  if (obj.command === 'execute') {
    runApp(decorate(String(obj.js), obj.isFlutter !== false), false);
  } else if (obj.command === 'executeReload') {
    runApp(String(obj.js), true);
  }
}

// Used by the bootstrapped flutter script to report Flutter errors separately from console output.
// eslint-disable-next-line @typescript-eslint/no-unused-vars -- called by name from compiled code
function reportFlutterError(e) {
  emit('stderr', e);
}

// Port of frame.dart _decorateJavaScript (new DDC, full run). dartPrint and window.onerror
// use this file's emit(), so output is capped and only goes to the app origin.
function decorate(js, isFlutter) {
  var libs = isFlutter
    ? '["dart_sdk_new", "flutter_web_new"]'
    : '["dart_sdk_new"]';
  return (
    'function dartPrint(message) { emit("stdout", message); }\n' +
    'window.onerror = function(message, url, line, column, error) {\n' +
    '  var errorMessage = error == null ? "" : ", error: " + error;\n' +
    '  emit("jserr", message + errorMessage);\n' +
    '};\n' +
    'require.config({ "baseUrl": ' +
    JSON.stringify(CONFIG.artifactsUrl) +
    ', "waitSeconds": 60,\n' +
    '  "onNodeCreated": function(node) { node.setAttribute("crossorigin", "anonymous"); } });\n' +
    '{\n' +
    'let __ddcInitCode = function() {' +
    js +
    '\n};\n' +
    'function contextLoaded() {\n' +
    '  __ddcInitCode();\n' +
    '  dartDevEmbedder.runMain("package:dartpad_sample/bootstrap.dart", {});\n' +
    (isFlutter ? '' : '  post({ sender: "frame", type: "started" });\n') +
    '}\n' +
    'function moduleLoaderLoaded() { require(' +
    libs +
    ', contextLoaded); }\n' +
    'require(["ddc_module_loader"], moduleLoaderLoaded);\n' +
    '}\n'
  );
}

function runApp(compiledScript, reload) {
  var blob = new Blob([compiledScript], { type: 'text/javascript' });
  var url = URL.createObjectURL(blob);
  if (reload) {
    dartDevEmbedder
      .hotReload([url], ['package:dartpad_sample/main.dart'])
      .then(function () {
        if (
          dartDevEmbedder.debugger.extensionNames.includes(
            'ext.flutter.reassemble'
          )
        ) {
          dartDevEmbedder.debugger.invokeExtension(
            'ext.flutter.reassemble',
            '{}'
          );
        }
        post({ sender: 'frame', type: 'reloaded' });
      })
      .catch(function (err) {
        post({
          sender: 'frame',
          type: 'jserr',
          message: 'Hot reload failed: ' + err,
        });
      });
    return;
  }
  _flutter.loader.loadEntrypoint({
    entrypointUrl: url,
    onEntrypointLoaded: async function (engineInitializer) {
      var appRunner = await engineInitializer.initializeEngine({
        canvasKitBaseUrl: canvasKitBaseUrl,
        assetBase: 'frame/',
      });
      appRunner.runApp();
      post({ sender: 'frame', type: 'started' });
    },
  });
}

// 4RGE: preload the module loader, the Dart SDK and the Flutter framework before
// saying `ready`. They are ~90 MB of DDC JavaScript to parse; doing it while the
// learner is still reading/typing makes the first Run take about a second instead
// of about five. No user code is involved: the compiled module only arrives with
// `execute`. If preloading fails we still say ready; the run will report the error.
/* eslint-disable @typescript-eslint/no-require-imports -- RequireJS (AMD) loader, not CommonJS */
function preload(done) {
  require.config({
    baseUrl: CONFIG.artifactsUrl,
    waitSeconds: 60,
    onNodeCreated: function (node) {
      node.setAttribute('crossorigin', 'anonymous');
    },
  });
  require(['ddc_module_loader'], function () {
    require(['dart_sdk_new', 'flutter_web_new'], done, done);
  }, done);
}
/* eslint-enable @typescript-eslint/no-require-imports */

// 4RGE: CanvasKit must match the engine the backend compiled for. The backend
// names it in /api/v3/version; we take that exact build from Google's CDN.
var canvasKitBaseUrl = null;
function resolveCanvasKit(done) {
  fetch(CONFIG.versionUrl, { cache: 'no-store' })
    .then(function (r) {
      return r.json();
    })
    .then(function (v) {
      if (v && /^[0-9a-f]{40}$/.test(v.engineVersion)) {
        canvasKitBaseUrl =
          CONFIG.canvasKitOrigin +
          '/flutter-canvaskit/' +
          v.engineVersion +
          '/';
      }
      done();
    })
    .catch(function () {
      done();
    });
}

window.addEventListener('load', function () {
  window.addEventListener('message', messageHandler, false);
  resolveCanvasKit(function () {
    preload(function () {
      post({ sender: 'frame', type: 'ready' });
    });
  });
});
