import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';
import { login } from './helpers/auth';
import { requireCompileService } from './helpers/runner';
import {
  admin,
  createUser,
  E2E_CLASS_PREFIX,
  uniqueEmail,
  uniqueUsername,
} from './helpers/users';

/**
 * V6: the teacher journey with the fake AI (AI_FAKE=1) and the real compiler:
 * create a class → import a lecture PDF → review → verify an exercise by
 * running its solution → publish → a student sees it → students grid + CSV.
 * Also: students and other teachers can't open the class's teacher pages.
 */

const DIR = 'docs/verification/V6';
test.describe.configure({ mode: 'serial' });
test.setTimeout(300_000);

let teacherEmail = '';
let classId = '';
let joinCode = '';
const classTitle = `${E2E_CLASS_PREFIX}Mobile Teach ${Date.now()}`;

async function lecturePdf(page: Page): Promise<Buffer> {
  const slide = (title: string, body: string) =>
    `<section style="page-break-after:always;height:100vh;font-family:Arial;padding:40px"><h1>${title}</h1><pre style="font-size:20px">${body}</pre></section>`;
  await page.setContent(
    slide(
      'Creating Interactive Applications',
      'CSC 311 Mobile Application Programming'
    ) +
      slide(
        'Plan',
        '1. What is state\n2. setState()\n3. TextField and onChanged'
      ) +
      slide(
        'What is State?',
        'State is data that can change while a screen is open.'
      ) +
      slide(
        'setState()',
        'void updateText(String text) {\n  setState(() {\n    _text = text;\n  });\n}'
      ) +
      slide(
        'TextField',
        'onChanged receives a function. Flutter calls it every time the text changes.'
      )
  );
  return page.pdf({ format: 'A4', landscape: true });
}

test.beforeAll(async () => {
  await requireCompileService();
  teacherEmail = uniqueEmail('teacher');
  await createUser(teacherEmail, {
    username: uniqueUsername('teach'),
    account_type: 'teacher',
    display_name: 'Dr. Test',
    onboarded: true,
  });
});

test('creates a class and imports a lecture', async ({ page }) => {
  const pdf = await lecturePdf(page);
  await login(page, teacherEmail);
  await expect(page).toHaveURL(/\/teach$/);
  await expect(
    page.getByRole('heading', { name: 'Set up your first class' })
  ).toBeVisible();
  await page.screenshot({ path: `${DIR}/01-teach-empty.png` });
  await page.getByLabel('Class name').fill(classTitle);
  await page.getByLabel('Course code (optional)').fill('CSC 311');
  await page.getByRole('button', { name: 'Create class' }).click();
  await expect(page).toHaveURL(/\/teach\/[0-9a-f-]{36}\/lectures/, {
    timeout: 20_000,
  });
  classId = /\/teach\/([0-9a-f-]{36})/.exec(page.url())![1];
  joinCode = (
    await admin.from('courses').select('join_code').eq('id', classId).single()
  ).data!.join_code!;

  await page.locator('input[type=file][accept*=".pdf"]').setInputFiles([
    {
      name: '6-Creating Interactive applications.pdf',
      mimeType: 'application/pdf',
      buffer: pdf,
    },
    {
      name: '6-home.dart',
      mimeType: 'text/plain',
      buffer: Buffer.from("void main() {\n  print('home');\n}\n"),
    },
  ]);
  await expect(page.getByText('With: 6-home.dart (code)')).toBeVisible();
  await page.screenshot({ path: `${DIR}/02-upload-ready.png` });
  await page.getByRole('button', { name: 'Import 1 lecture' }).click();
  await expect(page.getByText('Add more lectures')).toBeVisible({
    timeout: 240_000,
  });
  await page.screenshot({ path: `${DIR}/03-import-done.png` });
  await expect(page.getByText('Ready to review')).toBeVisible({
    timeout: 20_000,
  });
});

test('reviews, verifies an exercise for real, and publishes', async ({
  page,
}) => {
  await login(page, teacherEmail);
  await page.goto(`/teach/${classId}/lectures`);
  await page
    .getByRole('link', { name: /Review/ })
    .first()
    .click();
  await expect(page.getByRole('heading', { name: 'Understand' })).toBeVisible({
    timeout: 20_000,
  });
  await page.screenshot({
    path: `${DIR}/04-review-editor.png`,
    fullPage: true,
  });

  await page.getByRole('button', { name: /Write addTwo/ }).click();
  await expect(page.getByLabel(/Reference solution/)).toBeVisible();
  await page.getByRole('button', { name: 'Save and verify' }).click();
  await expect(
    page.getByText('Verified: the solution passes every check.')
  ).toBeVisible({ timeout: 150_000 });
  await page.screenshot({ path: `${DIR}/05-exercise-verified.png` });

  await page.getByLabel('Topic title').fill('State and setState');
  await page.getByLabel('Topic title').blur();
  await page.getByRole('button', { name: 'Publish', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Unpublish' })).toBeVisible({
    timeout: 20_000,
  });
  await expect(page.getByRole('radio', { name: 'Published' })).toHaveAttribute(
    'aria-checked',
    'true'
  );
  await page.screenshot({ path: `${DIR}/05b-published.png` });
});

test('a student joins and sees the published topic; teacher sees the student', async ({
  page,
  browser,
}) => {
  const studentEmail = uniqueEmail('stud');
  await createUser(studentEmail, {
    username: uniqueUsername('stud'),
    account_type: 'student',
    onboarded: true,
  });
  await login(page, studentEmail);
  await page.goto('/classes');
  await page.getByLabel('Class code').fill(joinCode);
  await page.getByRole('button', { name: 'Join', exact: true }).click();
  await expect(page).toHaveURL(new RegExp(`/c/${classId}`), {
    timeout: 20_000,
  });
  await expect(
    page.getByRole('link', { name: /State and setState/ })
  ).toBeVisible();

  // Students can't reach the teacher area.
  await page.goto(`/teach/${classId}`);
  await expect(page).toHaveURL(/\/classes$/);

  const ctx = await browser.newContext();
  const tp = await ctx.newPage();
  await login(tp, teacherEmail);
  await tp.goto(`/teach/${classId}/students`);
  await expect(tp.getByRole('heading', { name: '1 student' })).toBeVisible();
  await tp.screenshot({ path: `${DIR}/06-students.png` });
  const csv = await tp.request.get(`/api/teach/classes/${classId}/export`);
  expect(csv.status()).toBe(200);
  expect(await csv.text()).toContain('Username');
  await tp.goto(`/teach/${classId}`);
  await expect(
    tp.getByRole('heading', { name: "This week's pulse" })
  ).toBeVisible();
  await tp.getByRole('button', { name: "Write this week's pulse" }).click();
  await expect(
    tp.getByText('A 10-minute recap for your next lecture')
  ).toBeVisible({ timeout: 30_000 });
  await tp.screenshot({ path: `${DIR}/07-pulse.png`, fullPage: true });
  await tp.goto(`/teach/${classId}/exams`);
  await tp.getByRole('button', { name: 'New exam set' }).click();
  await tp.getByLabel('Name').fill('Exam 2');
  await tp.getByRole('checkbox').first().check();
  await tp.getByRole('button', { name: 'Save and publish' }).click();
  await expect(tp.getByRole('heading', { name: 'Exam 2' })).toBeVisible();
  await tp.goto(`/teach/${classId}/settings`);
  await expect(tp.getByRole('heading', { name: 'Joining' })).toBeVisible();
  await tp.screenshot({ path: `${DIR}/08-settings.png`, fullPage: true });
  await ctx.close();
});

test("another teacher can't open this class's teacher pages", async ({
  page,
}) => {
  const other = uniqueEmail('teacher');
  await createUser(other, {
    username: uniqueUsername('other'),
    account_type: 'teacher',
    onboarded: true,
  });
  await login(page, other);
  const res = await page.goto(`/teach/${classId}/lectures`);
  expect(res?.status()).toBe(404);
  const csv = await page.request.get(`/api/teach/classes/${classId}/export`);
  expect(csv.status()).toBe(404);
});
