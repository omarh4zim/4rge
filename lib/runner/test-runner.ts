import { exec, spawn } from 'child_process';
import { promisify } from 'util';
import * as fs from 'fs/promises';
import * as path from 'path';
import * as os from 'os';

const execAsync = promisify(exec);

export interface TestResult {
  passed: boolean;
  name?: string;
  errorSnippet?: string;
}

export interface RunnerResult {
  passed: boolean;
  durationMs: number;
  testResults: TestResult[];
  error?: string;
}

/**
 * Executes a Dart test suite against user code using the local Dart CLI.
 * (This is the local prototype for Phase 5 Track A before migrating to Fly.io Machines).
 */
export async function runDartTest(userCode: string, testCode: string): Promise<RunnerResult> {
  const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'dart-runner-'));
  
  try {
    const pubspec = `name: quest
environment:
  sdk: '>=3.0.0 <4.0.0'
dev_dependencies:
  test: any
`;
    await fs.writeFile(path.join(tempDir, 'pubspec.yaml'), pubspec);
    
    await fs.mkdir(path.join(tempDir, 'lib'));
    await fs.writeFile(path.join(tempDir, 'lib', 'solution.dart'), userCode);
    
    await fs.mkdir(path.join(tempDir, 'test'));
    await fs.writeFile(path.join(tempDir, 'test', 'solution_test.dart'), testCode);
    
    // We try to run without pub get if possible, but test package requires it.
    await execAsync('dart pub get', { cwd: tempDir, shell: process.platform === 'win32' });
    
    const start = Date.now();
    return await new Promise((resolve) => {
      const child = spawn('dart', ['test', '--reporter', 'json'], { cwd: tempDir, shell: process.platform === 'win32' });
      
      let stdout = '';
      let stderr = '';
      
      child.stdout.on('data', (data) => stdout += data);
      child.stderr.on('data', (data) => stderr += data);
      
      child.on('close', (code) => {
        const durationMs = Date.now() - start;
        const testResults = parseDartTestJson(stdout);
        
        // The overall submission is passed if all non-hidden tests passed and there's at least one test
        const allPassed = testResults.length > 0 && testResults.every(t => t.passed);
        
        let errorMsg = undefined;
        if (code !== 0 && testResults.length === 0) {
          errorMsg = stderr.trim() !== '' ? stderr : stdout;
        }
        
        resolve({
          passed: allPassed,
          durationMs,
          testResults,
          error: errorMsg
        });
      });
    });
  } catch (error: any) {
    return {
      passed: false,
      durationMs: 0,
      testResults: [],
      error: error.message
    };
  } finally {
    await fs.rm(tempDir, { recursive: true, force: true });
  }
}

function parseDartTestJson(output: string): TestResult[] {
  const lines = output.split('\n').filter(l => l.trim() !== '');
  const tests = new Map();
  
  for (const line of lines) {
    try {
      const event = JSON.parse(line);
      if (event.type === 'testStart') {
        tests.set(event.test.id, {
          name: event.test.name,
          passed: false, // default
          errorSnippet: undefined
        });
      } else if (event.type === 'testDone') {
        const test = tests.get(event.testID);
        if (test) {
          test.passed = event.result === 'success';
          test.hidden = event.hidden;
        }
      } else if (event.type === 'error') {
        const test = tests.get(event.testID);
        if (test) {
          test.errorSnippet = event.error;
        }
      }
    } catch (e) {
      // ignore
    }
  }
  
  return Array.from(tests.values())
    .filter(t => !t.hidden && !t.name?.startsWith('loading '))
    .map(t => ({
      passed: t.passed,
      name: t.name,
      errorSnippet: t.errorSnippet
    }));
}

/**
 * Executes a Flutter Widget Test (fallback for Track B validation if Playwright fails).
 */
export async function runFlutterWidgetTest(userCode: string, testCode: string): Promise<RunnerResult> {
  const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'flutter-test-'));
  
  try {
    const start = Date.now();
    await execAsync('flutter create --empty preview_app', { cwd: tempDir, shell: process.platform === 'win32' });
    const appDir = path.join(tempDir, 'preview_app');
    
    // Inject the student's code
    await fs.writeFile(path.join(appDir, 'lib', 'main.dart'), userCode);
    
    // Inject the test code
    await fs.mkdir(path.join(appDir, 'test'), { recursive: true });
    const fixedTestCode = testCode.replace('../lib/solution.dart', '../lib/main.dart');
    await fs.writeFile(path.join(appDir, 'test', 'widget_test.dart'), fixedTestCode);
    
    // Run the test
    let stdout = '';
    let stderr = '';
    const code = await new Promise<number>((resolve) => {
      // Use standard flutter test machine output
      const child = spawn('flutter', ['test', '--machine'], { cwd: appDir, shell: process.platform === 'win32' });
      child.stdout.on('data', (data) => stdout += data);
      child.stderr.on('data', (data) => stderr += data);
      child.on('close', (c) => resolve(c ?? 1));
    });

    const durationMs = Date.now() - start;
    const testResults = parseDartTestJson(stdout); // Machine output is the same JSON format as dart test --reporter json
    const allPassed = testResults.length > 0 && testResults.every(t => t.passed);
    
    let errorMsg = undefined;
    if (code !== 0 && testResults.length === 0) {
      errorMsg = stderr.trim() !== '' ? stderr : stdout;
    }
    
    return {
      passed: allPassed,
      durationMs,
      testResults,
      error: errorMsg
    };
  } catch (error: any) {
    return {
      passed: false,
      durationMs: 0,
      testResults: [],
      error: error.message
    };
  } finally {
    try {
      await fs.rm(tempDir, { recursive: true, force: true });
    } catch (e) {}
  }
}
