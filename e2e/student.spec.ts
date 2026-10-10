import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from './fixtures';
import { login } from './helpers/auth';
import {
  consoleLog,
  replaceCode,
  requireCompileService,
} from './helpers/runner';
import {
  addClassContent,
  admin,
  createClass,
  createStudentIn,
  createUser,
  uniqueEmail,
  uniqueUsername,
} from './helpers/users';

/**
 * V5: the student journey on the real runner (DartPad backend) with the fake
 * AI: join by code → class map → topic room (slides, walkthrough, predict,
 * run with input) → practice (fail, hint, pass) → tutor → exam prep.
 */

const DIR = 'docs/verification/V5';
const fixture = (f: string) =>
  readFileSync(join(__dirname, '..', '__tests__', 'fixtures', f), 'utf8');

test.describe.configure({ mode: 'serial' });
test.setTimeout(240_000);

let cls: Awaited<ReturnType<typeof createClass>>;
let ids: Awaited<ReturnType<typeof addClassContent>>;
let email = '';

test.beforeAll(async () => {
  await requireCompileService();
  cls = await createClass(`Mobile Apps ${Date.now()}`);
  ids = await addClassContent(cls.id);
  await admin.from('exams').insert({
    course_id: cls.id,
    title: 'Exam 2',
    exam_date: '2026-11-03',
    lecture_ids: [ids.lecture],
    question_count: 3,
    status: 'published',
  });
  email = uniqueEmail('stud');
  await createUser(email, {
    username: uniqueUsername('stud'),
    account_type: 'student',
    onboarded: true,
  });
});

test('joins by code and sees the topic map', async ({ page }) => {
  await login(page, email);
  await page.goto('/classes');
  await expect(
    page.getByRole('heading', { name: 'Join your first class' })
  ).toBeVisible();
  await page.screenshot({ path: `${DIR}/01-classes-empty.png` });
  await page.getByLabel('Class code').fill(cls.code);
  await expect(page.getByText("You're joining")).toBeVisible();
  await page.getByRole('button', { name: 'Join', exact: true }).click();
  await expect(page).toHaveURL(new RegExp(`/c/${cls.id}\\?joined=1`), {
    timeout: 20_000,
  });
  await expect(page.getByText(`You joined ${cls.title}`)).toBeVisible();
  await expect(
    page.getByRole('link', { name: /Classes and objects/ })
  ).toBeVisible();
  await expect(
    page.getByRole('link', { name: /Get ready for Exam 2/ })
  ).toBeVisible();
  await page.screenshot({ path: `${DIR}/02-class-map.png`, fullPage: true });
});

test('topic room: one step at a time, with Next naming the next step', async ({
  page,
}) => {
  await login(page, email);
  await page.goto(`/c/${cls.id}/t/${ids.topic}`);
  await expect(
    page.getByRole('heading', { level: 1, name: 'Classes and objects' })
  ).toBeVisible();
  await expect(page.getByText(/^Step 1 of \d+$/)).toBeVisible();
  await expect(
    page.getByRole('heading', { level: 2, name: 'Before you start' })
  ).toBeVisible();
  await page.screenshot({ path: `${DIR}/03-topic-room.png` });
  await page.getByRole('button', { name: /^Next: / }).click();
  await expect(page).toHaveURL(/\?step=2$/);
  await expect(page.getByText(/^Step 2 of \d+$/)).toBeVisible();
  await page.goBack();
  await expect(page.getByText(/^Step 1 of \d+$/)).toBeVisible();
});

test('topic room, read all: slides, quick check, walkthrough, predict, run with input', async ({
  page,
}) => {
  await login(page, email);
  await page.goto(`/c/${cls.id}/t/${ids.topic}?view=all`);
  await expect(
    page.getByRole('heading', { level: 1, name: 'Classes and objects' })
  ).toBeVisible();

  await page.getByRole('button', { name: 'Slide 3' }).click();
  await expect(page.getByRole('dialog')).toContainText('Create a simple class');
  await page.screenshot({ path: `${DIR}/04-slide-dialog.png` });
  await page.getByRole('button', { name: 'Close' }).click();

  await page.getByRole('button', { name: '3', exact: true }).click();
  await expect(page.getByText('Right.')).toBeVisible();

  await page.getByRole('button', { name: 'Walk me through it' }).click();
  await expect(page.getByText('Step 1 of 3')).toBeVisible();
  await page.getByRole('button', { name: 'Next line step' }).click();
  await expect(page.getByText('readLineSync() reads one line')).toBeVisible();
  await page.getByRole('button', { name: 'Your age is 19' }).click();
  await expect(page.getByText('You called it.')).toBeVisible();
  await page
    .locator('section[data-focus^="Example"]')
    .first()
    .screenshot({ path: `${DIR}/05-example-walkthrough.png` });

  await page.getByRole('button', { name: 'Run it' }).click();
  await expect(consoleLog(page)).toContainText('Your age is 19', {
    timeout: 120_000,
  });
  await page
    .locator('section[data-focus^="Example"]')
    .first()
    .screenshot({ path: `${DIR}/06-example-ran-with-input.png` });
});

test('practice: a failing Check, a hint, then a pass; level goes up', async ({
  page,
}) => {
  await login(page, email);
  await page.goto(`/c/${cls.id}/x/${ids.write}`);
  await expect(
    page.getByRole('heading', { level: 1, name: 'Delivery trips' })
  ).toBeVisible();

  await page.getByRole('button', { name: "I'm stuck: give me a hint" }).click();
  await expect(
    page.getByText('Start with the class and its constructor.')
  ).toBeVisible();
  await page.getByRole('button', { name: 'A bigger hint' }).click();
  await expect(
    page.getByText('This hint opens after 1 failed Check')
  ).toBeVisible();

  await page.getByRole('button', { name: 'Check', exact: true }).click();
  await expect(
    page.getByRole('status').getByText(/the task also needs/)
  ).toBeVisible({ timeout: 120_000 });
  await page.screenshot({ path: `${DIR}/07-practice-compile-names.png` });

  await replaceCode(page, fixture('delivery_trip.dart'), 'DeliveryTrip', {
    format: false,
  });
  await page.getByRole('button', { name: 'Check', exact: true }).click();
  await expect(page.getByText('Tempered. Every check passed.')).toBeVisible({
    timeout: 150_000,
  });
  await page.screenshot({ path: `${DIR}/08-practice-passed.png` });

  await page.goto(`/c/${cls.id}/x/${ids.predict}`);
  await page.getByLabel(/What will it print/).fill('x = 3');
  await page.getByRole('button', { name: 'Check my prediction' }).click();
  await expect(page.getByText('Tempered. Every check passed.')).toBeVisible({
    timeout: 150_000,
  });
  await page.screenshot({ path: `${DIR}/09-predict-passed.png` });

  await page.goto(`/c/${cls.id}`);
  await expect(page.getByText('1 of 1 topics got')).toBeVisible();
});

test('tutor answers in a stream and counts down the daily questions', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await login(page, email);
  await page.goto(`/c/${cls.id}/t/${ids.topic}`);
  await page
    .getByRole('button', { name: 'Explain this topic more simply' })
    .click();
  await expect(page.getByText('Good question.')).toBeVisible({
    timeout: 30_000,
  });
  await expect(page.getByText('29 questions left today')).toBeVisible();
  await page.screenshot({ path: `${DIR}/10-tutor.png` });

  // Google's free allowance used up: a plain message, the question stays in
  // the box to send later, and it doesn't use up one of the student's own.
  const box = page.getByRole('textbox', { name: 'Ask the tutor' });
  await box.fill('[fake:quota] Why does my loop stop?');
  await box.press('Enter');
  await expect(
    page.getByText(
      /Today's free AI allowance is used up\. It's back at \d{1,2}:\d{2}/
    )
  ).toBeVisible({ timeout: 30_000 });
  await expect(box).toHaveValue('[fake:quota] Why does my loop stop?');
  await expect(page.getByText('29 questions left today')).toBeVisible();
  await page.screenshot({
    path: 'docs/verification/V8/06-tutor-allowance-used.png',
  });
  // After a reload: nothing was saved, and the count is still right.
  await page.reload();
  await expect(page.getByText('Good question.')).toBeVisible();
  await expect(page.getByText('Why does my loop stop?')).toHaveCount(0);
  await expect(page.getByText('29 questions left today')).toBeVisible();
});

test('exam prep: skip through and get weak topics', async ({ page }) => {
  await login(page, email);
  await page.goto(`/c/${cls.id}`);
  await page.getByRole('link', { name: /Get ready for Exam 2/ }).click();
  await expect(
    page.getByRole('heading', { name: 'Get ready for Exam 2' })
  ).toBeVisible();
  await page.screenshot({ path: `${DIR}/11-exam-intro.png` });
  await page.getByRole('button', { name: 'Start' }).click();
  for (let k = 0; k < 3; k++) {
    await expect(page.getByText(`Question ${k + 1} of 3`)).toBeVisible();
    await page.getByRole('button', { name: 'Skip' }).click();
  }
  await expect(
    page.getByRole('heading', { name: '0 of 3 right' })
  ).toBeVisible();
  await expect(
    page.getByRole('heading', { name: 'Go back to these topics' })
  ).toBeVisible();
  await page.screenshot({ path: `${DIR}/12-exam-done.png` });
  await expect
    .poll(
      async () =>
        (
          await admin
            .from('exam_attempts')
            .select('total, correct')
            .eq('course_id', cls.id)
        ).data,
      { timeout: 15_000 }
    )
    .toEqual([{ total: 3, correct: 0 }]);
  await expect(page.getByText("Your result wasn't saved")).toHaveCount(0);
});

test('phone width: class map and topic room fit 360 px', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 });
  // A second student: the login limit (5 per 5 min per account) is real.
  const other = await createStudentIn(cls.id, 'phone');
  await login(page, other.email!);
  for (const path of [
    `/c/${cls.id}`,
    `/c/${cls.id}/t/${ids.topic}`,
    '/classes',
  ]) {
    await page.goto(path);
    await page.waitForLoadState('networkidle');
    const w = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(w, path).toBeLessThanOrEqual(360);
  }
  await page.goto(`/c/${cls.id}/t/${ids.topic}`);
  await page.screenshot({ path: `${DIR}/13-topic-360.png`, fullPage: true });
  await page.getByRole('button', { name: 'Ask the tutor' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.screenshot({ path: `${DIR}/14-tutor-sheet-360.png` });
});

test('an explain-only topic is got once every explain answer is in', async ({
  page,
}) => {
  const { data: topic, error: te } = await admin
    .from('topics')
    .insert({
      lecture_id: ids.lecture,
      course_id: cls.id,
      position: 2,
      title: 'Why one codebase',
      summary: 'Flutter draws its own widgets.',
      status: 'published',
      gen_status: 'ready',
      content: {
        sections: [
          {
            heading: 'One codebase',
            body: 'Flutter draws its own widgets, so one codebase runs on Android and iOS.',
            slides: [1],
          },
        ],
        checks: [],
      },
    })
    .select('id')
    .single();
  if (te) throw te;
  const { data: ex, error: xe } = await admin
    .from('exercises')
    .insert({
      topic_id: topic.id,
      course_id: cls.id,
      position: 1,
      kind: 'explain',
      title: 'Why one codebase?',
      prompt:
        'In your own words: why can one Flutter codebase run on Android and iOS?',
      runtime: 'dart',
      verified: true,
    })
    .select('id')
    .single();
  if (xe) throw xe;
  await admin.from('exercise_secrets').insert({
    exercise_id: ex.id,
    solution:
      'Flutter paints every pixel itself instead of using platform widgets.',
    hints: ['Who draws the buttons?'],
  });

  const other = await createStudentIn(cls.id, 'concept');
  await login(page, other.email!);
  await page.goto(`/c/${cls.id}/t/${topic.id}`);
  await expect(
    page.getByText('Answer them all to mark the topic as got.')
  ).toBeVisible();
  await page.goto(`/c/${cls.id}/x/${ex.id}`);
  await page
    .locator('#answer')
    .fill('Because Flutter draws the widgets itself on both phones.');
  await page.getByRole('button', { name: 'Get feedback' }).click();
  await expect(page.getByText('Getting there.')).toBeVisible();
  await page.goto(`/c/${cls.id}`);
  await expect(page.getByText('1 of 2 topics got')).toBeVisible();
  await page.screenshot({
    path: 'docs/verification/V8/05-explain-topic-got.png',
  });
});
