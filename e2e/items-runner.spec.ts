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
  tapFab,
} from './helpers/runner';
import { TEMPLATES } from '../lib/code/templates';

/** R4.5: CodeRunner wired into practice items, quests and lesson Run buttons (doc 13 §3). */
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

test('Flutter quest: the workspace preview runs the app in the phone', async ({
  page,
}) => {
  const { pub, items, username } = await enrolledLearner();
  // A Flutter-track quest next to the fixture's Dart one, in the same module.
  const { data: dartItem } = await admin
    .from('course_items')
    .select('module_id, quest_id')
    .eq('id', items.quest)
    .single();
  const { data: dartQuest } = await admin
    .from('quests')
    .select('author_id')
    .eq('id', dartItem!.quest_id!)
    .single();
  const { data: quest, error: qe } = await admin
    .from('quests')
    .insert({
      author_id: dartQuest!.author_id,
      track: 'flutter',
      instructions_md: '# Counter\n\nMake the button count.',
      starter_code: TEMPLATES.find((t) => t.id === 'counter')!.code,
      visible_checks: ['Tapping + increments the counter'],
    })
    .select('id')
    .single();
  if (qe) throw qe;
  await admin.from('quest_secrets').insert({
    quest_id: quest.id,
    solution_code: 'void main() {}',
    test_code: 'void main() {}',
  });
  const { data: item, error: ie } = await admin
    .from('course_items')
    .insert({
      module_id: dartItem!.module_id,
      kind: 'quest',
      title: 'Quest: counter',
      position: 50,
      published: true,
      xp: 20,
      quest_id: quest.id,
    })
    .select('id')
    .single();
  if (ie) throw ie;

  await login(page, username);
  await page.goto(`/courses/${pub.slug}/items/${item.id}`);
  await page.getByRole('button', { name: 'Run' }).click();
  await expectStatus(page, 'running');
  await page.waitForTimeout(1000);
  await tapFab(page);
  await expectConsoleLine(page, 'count=1');
  await expect(
    page.getByText('Tapping + increments the counter')
  ).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/24-flutter-quest-preview.png` });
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
