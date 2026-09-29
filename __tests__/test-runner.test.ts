import { describe, it, expect } from 'vitest';
import { runDartTest } from '../lib/runner/test-runner';

describe('Real Dart Test Runner (Track A)', () => {
  it('correctly executes a passing test suite', async () => {
    const userCode = `
int sumEvens(List<int> numbers) {
  int sum = 0;
  for (int n in numbers) {
    if (n % 2 == 0) sum += n;
  }
  return sum;
}
    `;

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
}
    `;

    const result = await runDartTest(userCode, testCode);
    
    expect(result.passed).toBe(true);
    expect(result.testResults.length).toBe(2);
    expect(result.testResults[0].passed).toBe(true);
    expect(result.testResults[1].passed).toBe(true);
    expect(result.durationMs).toBeGreaterThan(0);
  }, 20000); // 20s timeout since dart pub get takes a while on cold boot

  it('correctly captures a failing logic test', async () => {
    const brokenCode = `
int sumEvens(List<int> numbers) {
  int sum = 0;
  for (int n in numbers) {
    sum += n; // oops, forgot to check if even
  }
  return sum;
}
    `;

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
}
    `;

    const result = await runDartTest(brokenCode, testCode);
    
    expect(result.passed).toBe(false);
    expect(result.testResults.length).toBe(2);
    expect(result.testResults[0].passed).toBe(true);
    expect(result.testResults[1].passed).toBe(false);
    expect(result.testResults[1].errorSnippet).toContain('Expected: <12>');
    expect(result.testResults[1].errorSnippet).toContain('Actual: <21>');
  }, 20000);
  
  it('strictly rejects syntax errors / uncompilable code', async () => {
    const invalidCode = `
int sumEvens(List<int> numbers) {
  return 0 // missing semicolon
}
    `;

    const testCode = `
import 'package:test/test.dart';
import '../lib/solution.dart';

void main() {
  test('returns 0 for empty list', () {
    expect(sumEvens([]), equals(0));
  });
}
    `;

    const result = await runDartTest(invalidCode, testCode);
    
    expect(result.passed).toBe(false);
    // Since it fails to compile, there might be 0 test results and an overarching error string
    expect(result.error).toContain("Expected ';' after this");
  }, 20000);
});
