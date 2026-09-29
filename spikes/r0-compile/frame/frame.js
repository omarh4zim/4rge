// Copyright (c) 2023, the Dart project authors.  Please see the AUTHORS file
// for details. All rights reserved. Use of this source code is governed by a
// BSD-style license that can be found in the LICENSE file.
//
// Ported for the 4RGE R0 spike from dart-lang/dart-pad@8f0ff6e
// pkgs/dartpad_ui/web/frame.js. Changes from upstream (marked "4RGE"):
//  - messages are accepted only from ALLOWED_PARENT_ORIGIN (upstream accepts any parent);
//  - messages are posted to ALLOWED_PARENT_ORIGIN instead of '*';
//  - `restart` command (full reload of the frame) for the parent's Restart button.

// 4RGE: in production this is the app origin, baked in at deploy time.
var ALLOWED_PARENT_ORIGIN = 'http://localhost:5100';

function post(msg) {
  parent.postMessage(msg, ALLOWED_PARENT_ORIGIN);
}

// Handles incoming messages.
function messageHandler(e) {
  var obj = e.data;
  // Upstream: the frame must run with an opaque origin (sandbox without
  // allow-same-origin) and only listen to its parent.
  if (window.origin !== 'null' || e.source !== window.parent) return;
  // 4RGE: and the parent must be the app.
  if (e.origin !== ALLOWED_PARENT_ORIGIN) return;
  if (obj.command === 'execute') {
    runFlutterApp(obj.js, obj.canvasKitBaseUrl, false);
  } else if (obj.command === 'executeReload') {
    runFlutterApp(obj.js, obj.canvasKitBaseUrl, true);
  } else if (obj.command === 'restart') {
    location.reload();
  }
}

// Used by the bootstrapped flutter script to report Flutter errors to DartPad
// separately from console output.
function reportFlutterError(e) {
  post({ sender: 'frame', type: 'stderr', message: e });
}

function runFlutterApp(compiledScript, canvasKitBaseUrl, reload) {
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
      });
    return;
  }
  _flutter.loader.loadEntrypoint({
    entrypointUrl: url,
    onEntrypointLoaded: async function (engineInitializer) {
      let appRunner = await engineInitializer.initializeEngine({
        canvasKitBaseUrl: canvasKitBaseUrl,
        assetBase: 'frame/',
      });
      appRunner.runApp();
      post({ sender: 'frame', type: 'started' });
    },
  });
}

window.addEventListener('load', function () {
  window.addEventListener('message', messageHandler, false);
  post({ sender: 'frame', type: 'ready' });
});
