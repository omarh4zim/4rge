import { exec } from 'child_process';
import { promisify } from 'util';
import * as fs from 'fs/promises';
import * as path from 'path';
import * as os from 'os';

const execAsync = promisify(exec);

// In production, Track B uses a self-hosted dart-services container.
// Since the public dartpad.dev API now uses protobufs/gRPC-Web instead of simple JSON REST,
// we simulate the compiler pipeline locally using the native Flutter SDK to prove the output architecture.
async function compileFlutter(source: string) {
  const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'flutter-spike-'));
  try {
    const start = Date.now();
    // Scaffold minimal flutter web project
    await execAsync('flutter create --platforms web --empty preview_app', { cwd: tempDir, shell: process.platform === 'win32' });
    const appDir = path.join(tempDir, 'preview_app');
    
    // Inject the student's code
    await fs.writeFile(path.join(appDir, 'lib', 'main.dart'), source);
    
    // Compile using dart2js (simulating dart-services compilation)
    try {
      await execAsync('flutter build web --profile', { cwd: appDir, shell: process.platform === 'win32' });
      // The compiled artifact
      const mainJs = await fs.readFile(path.join(appDir, 'build', 'web', 'main.dart.js'), 'utf8');
      return { success: true, duration: Date.now() - start, js: mainJs };
    } catch (e: any) {
      return { success: false, duration: Date.now() - start, error: e.stdout || e.message };
    }
  } finally {
    await fs.rm(tempDir, { recursive: true, force: true });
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
  console.log('Simulating dart-services via native flutter compiler (cold boot)...');
  const validRes = await compileFlutter(validFlutterCode);
  console.log('Duration:', validRes.duration, 'ms');
  console.log('Success:', validRes.success);
  
  if (validRes.success && validRes.js) {
    console.log('JS payload size:', (validRes.js.length / 1024).toFixed(2), 'KB');
    
    // We construct the HTML harness. We write the JS to a separate file to keep the HTML clean and bypass escaping hell.
    await fs.writeFile(path.join(outDir, 'payload.js'), validRes.js);
    
    const htmlHarness = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>FlutterCraft Preview Spike</title>
  <style>
    body { margin: 0; padding: 0; display: flex; justify-content: center; align-items: center; height: 100vh; background: #f0f0f0; }
    /* The phone shell iframe */
    iframe { border: none; width: 375px; height: 812px; border-radius: 40px; box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.25); background: white; }
  </style>
</head>
<body>
  <!-- Strictly sandboxed: allow-scripts is enabled, but allow-same-origin is OMITTED -->
  <iframe sandbox="allow-scripts" srcdoc="
    &lt;!DOCTYPE html&gt;
    &lt;html&gt;
    &lt;head&gt;
      &lt;meta charset=&quot;UTF-8&quot;&gt;
      &lt;meta content=&quot;IE=Edge&quot; http-equiv=&quot;X-UA-Compatible&quot;&gt;
      &lt;meta name=&quot;description&quot; content=&quot;A new Flutter project.&quot;&gt;
      &lt;base href=&quot;/&quot;&gt;
      &lt;script src=&quot;flutter.js&quot; defer&gt;&lt;/script&gt;
    &lt;/head&gt;
    &lt;body&gt;
      &lt;script src=&quot;payload.js&quot;&gt;&lt;/script&gt;
    &lt;/body&gt;
    &lt;/html&gt;
  "></iframe>
</body>
</html>`;

    await fs.writeFile(path.join(outDir, 'preview-test.html'), htmlHarness);
    console.log('Generated sandbox harness at:', path.join(outDir, 'preview-test.html'));
  }

  console.log('\\n--- 2. Compiling Invalid Flutter Syntax ---');
  const invalidRes = await compileFlutter(invalidFlutterCode);
  console.log('Duration:', invalidRes.duration, 'ms');
  console.log('Success:', invalidRes.success);
  if (!invalidRes.success) {
    // Extract just the compiler diagnostic message, skipping the massive stack trace.
    const diagnostic = (invalidRes.error || '').split('\\n').find(line => line.includes('Error:')) || invalidRes.error?.substring(0, 200);
    console.log('Diagnostics:', diagnostic);
  }
}

run();
