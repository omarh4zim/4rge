import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from './fixtures';
import { login } from './helpers/auth';
import {
  consoleLog,
  expectStatus,
  replaceCode,
  requireCompileService,
} from './helpers/runner';
import {
  addClassContent,
  AGE_PROGRAM,
  createClass,
  createStudentIn,
} from './helpers/users';

/**
 * The runner on Google's public DartPad backend (docs/01-architecture.md
 * §Runner, §Checks): Run, console input, and real-execution Checks for Dart and
 * Flutter, with attempts recorded through record_attempt.
 */

const fixture = (f: string) =>
  readFileSync(join(__dirname, '..', '__tests__', 'fixtures', f), 'utf8');

test.describe.configure({ mode: 'serial' });
test.setTimeout(180_000);
// These drive /dev/runner, which production builds answer with a 404
// (checked in security-headers.spec.ts).
test.skip(!!process.env.E2E_PROD, '/dev/runner exists only in development');

let ids: Awaited<ReturnType<typeof addClassContent>>;
let studentEmail = '';

test.beforeAll(async () => {
  await requireCompileService();
  const cls = await createClass(`Runner ${Date.now()}`);
  ids = await addClassContent(cls.id);
  const student = await createStudentIn(cls.id, 'runner');
  studentEmail = student.email!;
});

test('console input: the Input box feeds stdin.readLineSync()', async ({
  page,
}) => {
  await login(page, studentEmail);
  await page.goto('/dev/runner?stdin=19');
  await replaceCode(page, AGE_PROGRAM, 'readLineSync', { format: false });
  await page.getByLabel('Input').focus();
  await page.getByRole('button', { name: 'Run' }).click();
  await expectStatus(page, 'running', 120_000);
  await expect(consoleLog(page)).toContainText('Your age is 19', {
    timeout: 20_000,
  });
  await page.screenshot({ path: 'docs/verification/V3/01-stdin-run.png' });
});

test('Dart check: an empty program fails with the missing names, the solution passes', async ({
  page,
}) => {
  await login(page, studentEmail);
  await page.goto(`/dev/runner?exercise=${ids.write}`);

  await replaceCode(page, 'void main() {\n}\n', 'main', { format: false });
  await page.getByRole('button', { name: 'Check' }).click();
  const outcome = page.getByTestId('check-outcome');
  await expect(outcome).toHaveAttribute('data-kind', 'compile', {
    timeout: 60_000,
  });
  await expect(outcome).toContainText('DeliveryTrip');
  await expect(page.getByTestId('attempt-saved')).toHaveText('level:learning');

  await replaceCode(page, fixture('delivery_trip.dart'), 'DeliveryTrip', {
    format: false,
  });
  await page.getByRole('button', { name: 'Check' }).click();
  await expect(outcome).toHaveAttribute('data-passed', 'true', {
    timeout: 120_000,
  });
  await expect(outcome).toContainText('"passed": 4');
  // Wait for the pass to be recorded: the Flutter test below counts on it.
  await expect(page.getByTestId('attempt-saved')).toHaveText('level:learning');
  await page.screenshot({
    path: 'docs/verification/V3/02-dart-check-pass.png',
  });
});

test('Dart check: a keyword-stuffed program that does not work fails', async ({
  page,
}) => {
  await login(page, studentEmail);
  await page.goto(`/dev/runner?exercise=${ids.write}`);
  const fake = `// DeliveryTrip isLongTrip calculateTotalFees forEach University 75.5
class DeliveryTrip {
  String destination;
  double distance;
  double deliveryFee;
  DeliveryTrip(this.destination, this.distance, this.deliveryFee);
  double totalCost() => 0;
}
bool isLongTrip(DeliveryTrip trip) => true;
List<DeliveryTrip> findLongTrips(List<DeliveryTrip> trips) => trips;
double calculateTotalFees(List<DeliveryTrip> trips) => 0;
void printTrips(List<DeliveryTrip> trips) {}
void main() { print('Total cost of all trips: 75.5'); }
`;
  await replaceCode(page, fake, 'DeliveryTrip', { format: false });
  await page.getByRole('button', { name: 'Check' }).click();
  const outcome = page.getByTestId('check-outcome');
  await expect(outcome).toHaveAttribute('data-kind', 'done', {
    timeout: 120_000,
  });
  await expect(outcome).toHaveAttribute('data-passed', 'false');
  await expect(outcome).toContainText('A negative distance becomes 0');
});

test('Flutter check: the starter fails, the tip calculator passes by typing and tapping', async ({
  page,
}) => {
  await login(page, studentEmail);
  await page.goto(`/dev/runner?exercise=${ids.build}`);

  await replaceCode(
    page,
    "import 'package:flutter/material.dart';\n\nvoid main() => runApp(const MaterialApp(home: Text('Start here')));\n",
    'Start here',
    { format: false }
  );
  await page.getByRole('button', { name: 'Check' }).click();
  const outcome = page.getByTestId('check-outcome');
  await expect(outcome).toHaveAttribute('data-kind', 'done', {
    timeout: 150_000,
  });
  await expect(outcome).toHaveAttribute('data-passed', 'false');
  await expect(outcome).toContainText('Could not find a button labelled');

  await replaceCode(page, fixture('tip_calculator.dart'), 'MyApp', {
    format: false,
  });
  await page.getByRole('button', { name: 'Check' }).click();
  await expect(outcome).toHaveAttribute('data-passed', 'true', {
    timeout: 150_000,
  });
  await expect(page.getByTestId('attempt-saved')).toHaveText('level:got_it');
  await page.screenshot({
    path: 'docs/verification/V3/03-flutter-check-pass.png',
  });
});
