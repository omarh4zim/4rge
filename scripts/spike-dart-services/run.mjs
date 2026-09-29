import fs from 'fs/promises';
import path from 'path';

const API_URL = 'https://stable.api.dartpad.dev/api/compileDDC';

async function compileFlutter(source) {
  const start = Date.now();
  try {
    const response = await fetch(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ source })
    });
    const duration = Date.now() - start;
    const data = await response.json().catch(() => null);
    
    if (!response.ok) {
      return { success: false, duration, error: data || response.statusText };
    }
    return { success: true, duration, js: data.result };
  } catch (e) {
    return { success: false, duration: Date.now() - start, error: e.message };
  }
}

const validFlutterCode = `
import 'package:flutter/material.dart';

void main() {
  runApp(const MyApp());
}

class MyApp extends StatelessWidget {
  const MyApp({super.key});
  
  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      home: Scaffold(
        appBar: AppBar(title: const Text('FlutterCraft UI Spike')),
        body: Center(
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Card(
                child: Padding(
                  padding: const EdgeInsets.all(16.0),
                  child: Text('Sandboxed Rendering', style: TextStyle(fontSize: 20)),
                ),
              ),
              const SizedBox(height: 20),
              ElevatedButton(
                onPressed: () {},
                child: const Text('Click Me'),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
`;

const invalidFlutterCode = `
import 'package:flutter/material.dart';

void main() {
  runApp(const MyApp());
}

class MyApp extends StatelessWidget {
  const MyApp({super.key});
  
  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      home: Scaffold(
        appBar: AppBar(title: Text('Broken')),
        body: Center(
          child: Column(
            children: [
              Text('Missing bracket')
            // Missing closing brackets
          ),
        ),
      ),
    );
  }
}
`;

async function run() {
  const outDir = path.join(process.cwd(), 'scripts', 'spike-dart-services');
  await fs.mkdir(outDir, { recursive: true });

  console.log('--- 1. Compiling Valid Flutter UI ---');
  const validRes = await compileFlutter(validFlutterCode);
  console.log('Duration:', validRes.duration, 'ms');
  console.log('Success:', validRes.success);
  
  if (validRes.success && validRes.js) {
    console.log('JS payload size:', (validRes.js.length / 1024).toFixed(2), 'KB');
    
    // We create the inner script in base64 to avoid quotes/escaping hell in srcdoc
    const innerHtml = `
      <!DOCTYPE html>
      <html>
      <head>
        <script src="https://cdn.jsdelivr.net/gh/flutter/flutter@master/packages/flutter_web_plugins/lib/src/plugin_registry.js"></script>
        <script src="https://unpkg.com/requirejs@2.3.6/require.js"></script>
        <script>
          window.addEventListener('load', function() {
            var script = document.createElement('script');
            script.type = 'application/javascript';
            script.innerHTML = decodeURIComponent(escape(atob('${Buffer.from(validRes.js, 'utf8').toString('base64')}')));
            document.body.appendChild(script);
          });
        </script>
      </head>
      <body></body>
      </html>
    `;

    const htmlHarness = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>FlutterCraft Preview Spike</title>
</head>
<body>
  <iframe sandbox="allow-scripts" srcdoc="${innerHtml.replace(/"/g, '&quot;')}"></iframe>
</body>
</html>`;

    await fs.writeFile(path.join(outDir, 'preview-test.html'), htmlHarness);
    console.log('Generated sandbox harness at:', path.join(outDir, 'preview-test.html'));
  } else {
    console.log('Error:', validRes.error);
  }

  console.log('\\n--- 2. Compiling Invalid Flutter Syntax ---');
  const invalidRes = await compileFlutter(invalidFlutterCode);
  console.log('Duration:', invalidRes.duration, 'ms');
  console.log('Success:', invalidRes.success);
  if (!invalidRes.success) {
    console.log('Diagnostics:', JSON.stringify(invalidRes.error, null, 2));
  }
}

run();
