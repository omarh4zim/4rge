import { exec, spawn } from 'child_process';
import { promisify } from 'util';
import * as fs from 'fs/promises';
import * as path from 'path';
import * as os from 'os';

const execAsync = promisify(exec);

async function runDartTest(userCode: string, testCode: string) {
  const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'dart-runner-'));
  
  try {
    // Write pubspec.yaml
    const pubspec = `name: quest
environment:
  sdk: '>=3.0.0 <4.0.0'
dev_dependencies:
  test: any
`;
    await fs.writeFile(path.join(tempDir, 'pubspec.yaml'), pubspec);
    
    // Write code
    await fs.mkdir(path.join(tempDir, 'lib'));
    await fs.writeFile(path.join(tempDir, 'lib', 'solution.dart'), userCode);
    
    // Write test
    await fs.mkdir(path.join(tempDir, 'test'));
    await fs.writeFile(path.join(tempDir, 'test', 'solution_test.dart'), testCode);
    
    // Get dependencies
    await execAsync('dart pub get', { cwd: tempDir });
    
    // Run tests
    const start = Date.now();
    return await new Promise((resolve) => {
      const child = spawn('dart', ['test', '--reporter', 'json'], { cwd: tempDir, shell: process.platform === 'win32' });
      
      let stdout = '';
      let stderr = '';
      
      child.stdout.on('data', (data) => stdout += data);
      child.stderr.on('data', (data) => stderr += data);
      
      child.on('close', (code) => {
        const duration = Date.now() - start;
        const results = parseDartTestJson(stdout);
        resolve({
          success: code === 0,
          duration,
          results,
          rawOutput: stdout,
          rawError: stderr
        });
      });
    });
  } finally {
    // Cleanup
    await fs.rm(tempDir, { recursive: true, force: true });
  }
}

function parseDartTestJson(output: string) {
  const lines = output.split('\n').filter(l => l.trim() !== '');
  const tests = new Map();
  
  for (const line of lines) {
    try {
      const event = JSON.parse(line);
      if (event.type === 'testStart') {
        tests.set(event.test.id, {
          name: event.test.name,
          status: 'running',
          error: null
        });
      } else if (event.type === 'testDone') {
        const test = tests.get(event.testID);
        if (test) {
          test.status = event.result; // "success", "failure", "error"
          test.hidden = event.hidden;
        }
      } else if (event.type === 'error') {
        const test = tests.get(event.testID);
        if (test) {
          test.error = event.error;
          test.stackTrace = event.stackTrace;
        }
      }
    } catch (e) {
      // ignore non-json lines
    }
  }
  
  return Array.from(tests.values()).filter(t => !t.hidden && !t.name.startsWith('loading '));
}

// === Tests ===

const testCode = `
import 'package:test/test.dart';
import '../lib/solution.dart';

void main() {
  test('returns 0 for empty list', () {
    expect(sumEvens([]), equals(0));
  });
  
  test('sums only even numbers', () {
    expect(sumEvens([1, 2, 3, 4, 5, 6]), equals(12));
  });
  
  test('handles all odds', () {
    expect(sumEvens([1, 3, 5]), equals(0));
  });
}
`;

const validSolution = `
int sumEvens(List<int> numbers) {
  int sum = 0;
  for (int n in numbers) {
    if (n % 2 == 0) sum += n;
  }
  return sum;
}
`;

const brokenLogic = `
int sumEvens(List<int> numbers) {
  int sum = 0;
  for (int n in numbers) {
    sum += n; // oops, forgot to check if even
  }
  return sum;
}
`;

const adversarialCode = `
// sumEvens List<int> numbers
// I am cheating by matching the regex!
int sumEvens(List<int> numbers) {
  return 12; // Hardcoding the result for the specific test case
}
`;

async function run() {
  console.log('--- 1. Valid Solution ---');
  const res1 = await runDartTest(validSolution, testCode) as any;
  console.log('Duration:', res1.duration, 'ms');
  console.log('Passed:', res1.success);
  console.log('Results:', JSON.stringify(res1.results, null, 2));
  
  console.log('\\n--- 2. Broken Logic ---');
  const res2 = await runDartTest(brokenLogic, testCode) as any;
  console.log('Duration:', res2.duration, 'ms');
  console.log('Passed:', res2.success);
  console.log('Results:', JSON.stringify(res2.results.map(r => ({ name: r.name, status: r.status, errorSnippet: r.error?.substring(0, 100) })), null, 2));

  console.log('\\n--- 3. Adversarial Attack ---');
  const res3 = await runDartTest(adversarialCode, testCode) as any;
  console.log('Duration:', res3.duration, 'ms');
  console.log('Passed:', res3.success);
  console.log('Results:', JSON.stringify(res3.results.map(r => ({ name: r.name, status: r.status, errorSnippet: r.error?.substring(0, 100) })), null, 2));
}

run().catch(console.error);
