import { test, expect } from '@playwright/test';
import { login } from './helpers/auth';
import {
  addCourseContent,
  admin,
  createPublicCourse,
  createUser,
  uniqueEmail,
  uniqueUsername,
} from './helpers/users';
import {
  expectConsoleLine,
  expectStatus,
  requireCompileService,
} from './helpers/runner';

/** R4.5: CodeRunner wired into practice items and lesson Run buttons (doc 13 §3). */
const SHOTS = 'docs/verification/R4';

test.describe.configure({ mode: 'serial', timeout: 120_000 });
// See sandbox.spec.ts: the fake x-forwarded-for breaks the frame's CORS preflight.
test.use({ viewport: { width: 1440, height: 900 }, extraHTTPHeaders: {} });
test.beforeAll(requireCompileService);

async function enrolledLearner() {
  const pub = await createPublicCourse(`Runner Course ${Date.now()}`);
  const items = await addCourseContent(pub.id, pub.owner.id);
  const username = uniqueUsername('run');
  const user = await createUser(uniqueEmail('runner'), {
    username,
    account_type: 'self_learner',
    onboarded: true,
  });
  await admin
    .from('enrollments')
    .insert({ user_id: user.id, course_id: pub.id });
  return { pub, items, username };
}

test('practice item: Run compiles the starter code and the console shows its output', async ({
  page,
}) => {
  const { pub, items, username } = await enrolledLearner();
  await login(page, username);
  await page.goto(`/courses/${pub.slug}/items/${items.practice}`);
  await page.getByRole('button', { name: 'Run' }).click();
  await expectStatus(page, 'running');
  await expectConsoleLine(page, 'Hello');
  // A Dart program: the phone pane shows the console-program note.
  await expect(
    page.getByText('Console program', { exact: true })
  ).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/13-practice-item-run.png` });
});

test('lesson: the Run button on a Dart block runs it inline', async ({
  page,
}) => {
  const { pub, items, username } = await enrolledLearner();
  await login(page, username);
  await page.goto(`/courses/${pub.slug}/items/${items.lesson}`);
  await page.getByRole('button', { name: 'Run' }).first().click();
  await expectStatus(page, 'running');
  await expectConsoleLine(page, 'Hello, Ada!');
  await page.screenshot({
    path: `${SHOTS}/14-lesson-run-inline.png`,
    fullPage: true,
  });
});
