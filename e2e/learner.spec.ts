/**
 * R3 learner experience (REBUILD-PLAN R3 DoD, doc 08 flows #1 and #4).
 */
import { expect, test } from '@playwright/test';
import { login } from './helpers/auth';
import {
  addCourseContent,
  admin,
  createPrivateCourse,
  createPublicCourse,
  createUser,
  uniqueEmail,
  uniqueUsername,
} from './helpers/users';

async function student(
  tag: string,
  type: 'student' | 'self_learner' = 'student',
  public_profile = false
) {
  const username = uniqueUsername(tag);
  const user = await createUser(uniqueEmail(tag), {
    username,
    account_type: type,
    onboarded: true,
    public_profile,
  });
  return { username, user };
}

test('signed out: /courses lists public courses only; course pages need a login', async ({
  page,
}) => {
  const pub = await createPublicCourse(`Open Dart ${Date.now()}`);
  const priv = await createPrivateCourse(`Secret Class ${Date.now()}`);

  await page.goto('/courses');
  await expect(page).toHaveURL(/\/courses$/);
  await expect(page.getByRole('heading', { name: pub.title })).toBeVisible();
  await expect(page.getByText(priv.title)).toHaveCount(0);
  await expect(
    page.getByRole('link', { name: 'Sign up to join' })
  ).toBeVisible();

  await page.goto(`/courses/${pub.slug}`);
  await expect(page).toHaveURL(
    new RegExp(`/login\\?next=%2Fcourses%2F${pub.slug}`)
  );
});

test('self-learner enrolls from the catalog, reads a lesson and earns XP', async ({
  page,
}) => {
  const pub = await createPublicCourse(`Dart Basics ${Date.now()}`);
  const items = await addCourseContent(pub.id, pub.owner.id);
  const me = await student('selfie', 'self_learner');
  await login(page, me.username);

  await page.goto('/courses');
  await page.getByRole('button', { name: `Enroll in ${pub.title}` }).click();
  await expect(page).toHaveURL(new RegExp(`/courses/${pub.slug}$`), {
    timeout: 20_000,
  });
  await expect(
    page.getByRole('progressbar', { name: 'Course progress' })
  ).toHaveAttribute('aria-valuenow', '0');

  // Path: released items in order, the unpublished one hidden, week 2 locked.
  await expect(page.getByRole('link', { name: /^Variables/ })).toHaveAttribute(
    'aria-current',
    'step'
  );
  await expect(page.getByText('Draft lesson')).toHaveCount(0);
  await expect(page.getByText('Your first widget')).toHaveCount(0);
  await expect(page.getByText(/^Opens /)).toBeVisible();
  await expect(page.getByText(/^Due /)).toBeVisible();

  await page.getByRole('link', { name: 'Start here' }).click();
  await expect(page).toHaveURL(new RegExp(`/items/${items.lesson}$`));
  await expect(
    page.getByRole('heading', { name: 'Variables', level: 1 })
  ).toBeVisible();
  // R4: the lesson's Dart block has a real Run button (e2e/items-runner.spec.ts runs it).
  await expect(page.getByRole('button', { name: 'Run' }).first()).toBeEnabled();
  await page.getByRole('button', { name: 'Mark as read' }).click();
  await expect(page.getByText('Read · +2 XP')).toBeVisible();

  const { data: xp } = await admin
    .from('xp_events')
    .select('amount, reason')
    .eq('user_id', me.user.id);
  expect(xp).toEqual([{ amount: 2, reason: 'lesson_read' }]);

  // The locked item can't be opened by URL either.
  const res = await page.goto(`/courses/${pub.slug}/items/${items.locked}`);
  expect(res?.status()).toBe(404);
});

test('student joins a private class by code from /courses and sees both courses on the dashboard', async ({
  page,
}) => {
  const pub = await createPublicCourse(`Flutter Start ${Date.now()}`);
  const cls = await createPrivateCourse(`Mobile Apps ${Date.now()}`);
  const me = await student('joiner');
  await admin
    .from('enrollments')
    .insert({ user_id: me.user.id, course_id: pub.id });
  await login(page, me.username);

  await page.goto('/courses');
  await page.getByLabel('Class code').fill(cls.code.toLowerCase());
  await page.getByRole('button', { name: 'Find class' }).click();
  await expect(page.getByText("You're about to join")).toBeVisible();
  await expect(page.getByText(cls.title)).toBeVisible();
  await page.getByRole('button', { name: 'Join class' }).click();
  await expect(page).toHaveURL(new RegExp(`/courses/${cls.slug}\\?joined=1$`), {
    timeout: 20_000,
  });
  await expect(page.getByText(`Welcome to ${cls.title}`)).toBeVisible();

  await page.goto('/dashboard');
  const courses = page.getByRole('region', { name: 'Your courses' });
  await expect(courses.getByText(pub.title)).toBeVisible();
  await expect(courses.getByText(cls.title)).toBeVisible();
});

test('a wrong class code says so; a non-member gets 404 on a private course', async ({
  page,
}) => {
  const cls = await createPrivateCourse(`Hidden ${Date.now()}`);
  const me = await student('outsider');
  await login(page, me.username);

  await page.goto('/courses');
  await page.getByLabel('Class code').fill('ZZZZ9QRS');
  await page.getByRole('button', { name: 'Find class' }).click();
  await expect(page.getByText('No open class uses that code')).toBeVisible();

  const res = await page.goto(`/courses/${cls.slug}`);
  expect(res?.status()).toBe(404);
});

test('quiz is graded on the server: wrong answers earn nothing, a pass earns XP once', async ({
  page,
}) => {
  const cls = await createPrivateCourse(`Quiz Class ${Date.now()}`);
  const items = await addCourseContent(cls.id, cls.teacher.id);
  const me = await student('quizzer');
  await admin
    .from('enrollments')
    .insert({ user_id: me.user.id, course_id: cls.id });
  await login(page, me.username);

  await page.goto(`/courses/${cls.slug}/items/${items.quiz}`);
  await page
    .getByRole('group', { name: /compile-time constant/ })
    .getByLabel('final')
    .check();
  await page
    .getByRole('group', { name: /Which can be set once/ })
    .getByLabel('static')
    .check();
  await page.getByRole('button', { name: 'Check answers' }).click();
  await expect(page.getByText('Not passed yet')).toBeVisible();
  let { data: xp } = await admin
    .from('xp_events')
    .select('amount')
    .eq('user_id', me.user.id);
  expect(xp).toEqual([]);

  await page
    .getByRole('group', { name: /compile-time constant/ })
    .getByLabel('const')
    .check();
  await page
    .getByRole('group', { name: /Which can be set once/ })
    .getByLabel('final')
    .check();
  await page.getByRole('button', { name: 'Check answers' }).click();
  await expect(page.getByText('2 / 2 correct')).toBeVisible();
  await expect(page.getByText('Passed! +10 XP.')).toBeVisible();

  await page.getByRole('button', { name: 'Check again' }).click();
  await expect(page.getByText('2 / 2 correct')).toBeVisible();
  ({ data: xp } = await admin
    .from('xp_events')
    .select('amount, reason')
    .eq('user_id', me.user.id));
  expect(xp).toEqual([{ amount: 10, reason: 'quiz_pass' }]);
});

test('practice workspace saves drafts; submit waits for R5', async ({
  page,
}) => {
  const cls = await createPrivateCourse(`Practice Class ${Date.now()}`);
  const items = await addCourseContent(cls.id, cls.teacher.id);
  const me = await student('drafter');
  await admin
    .from('enrollments')
    .insert({ user_id: me.user.id, course_id: cls.id });
  await login(page, me.username);

  await page.goto(`/courses/${cls.slug}/items/${items.quest}`);
  await expect(
    page.getByText('sumEvens([1, 2, 3, 4]) returns 6').first()
  ).toBeVisible();
  await expect(
    page.getByRole('button', { name: /Submit · soon/ }).first()
  ).toBeDisabled();

  const editor = page.locator('.monaco-editor').first();
  await expect(editor).toBeVisible({ timeout: 30_000 });
  await editor.click();
  await page.keyboard.press('ControlOrMeta+End');
  await page.keyboard.type('// my draft');
  await expect(page.getByText('Draft saved').first()).toBeVisible({
    timeout: 15_000,
  });
  // Saves are debounced while typing; wait for the final text to land.
  await expect
    .poll(
      async () =>
        (
          await admin
            .from('item_progress')
            .select('draft_code')
            .eq('user_id', me.user.id)
            .eq('item_id', items.quest)
            .single()
        ).data?.draft_code ?? '',
      { timeout: 15_000 }
    )
    .toContain('// my draft');
});

test('leaderboard shows public fields; /u/[username] works signed out', async ({
  page,
  browser,
}) => {
  const me = await student('leader', 'student', true);
  await admin
    .from('profiles')
    .update({ total_xp: 999_000 })
    .eq('id', me.user.id);
  await login(page, me.username);
  await page.goto('/leaderboard');
  const row = page.getByRole('row', { name: new RegExp(me.username) });
  await expect(row).toBeVisible();
  await expect(row).toHaveAttribute('aria-current', 'true');
  await expect(page.getByText(/@test\.local/)).toHaveCount(0);

  const anon = await browser.newContext();
  const p2 = await anon.newPage();
  await p2.goto(`/u/${me.username}`);
  await expect(p2.getByText(`@${me.username}`).first()).toBeVisible();
  await expect(p2.getByText('999,000 XP')).toBeVisible();
  await expect(p2.getByRole('link', { name: 'Log in' })).toBeVisible();
  const missing = await p2.goto('/u/nobody_by_this_name');
  expect(missing?.status()).toBe(404);
  await anon.close();
});

test('public profiles are opt-in: private by default, public after the Settings toggle', async ({
  page,
  browser,
}) => {
  const me = await student('optin');
  await admin.from('profiles').update({ total_xp: 1_234 }).eq('id', me.user.id);
  const anon = await browser.newContext();
  const visitor = await anon.newPage();

  // Default off: a 404 for visitors, and not on the global board for others.
  let res = await visitor.goto(`/u/${me.username}`);
  expect(res?.status()).toBe(404);
  const other = await student('peer');
  const ctx = await browser.newContext();
  const peer = await ctx.newPage();
  await login(peer, other.username);
  await peer.goto('/leaderboard');
  await expect(
    peer.getByRole('heading', { name: 'Leaderboard' })
  ).toBeVisible();
  await expect(peer.getByText(`@${me.username}`)).toHaveCount(0);

  // The owner still sees their own page, with a note, and their own row.
  await login(page, me.username);
  await page.goto(`/u/${me.username}`);
  await expect(page.getByText('Only you can see this page.')).toBeVisible();
  await page.goto('/leaderboard');
  await expect(page.getByText(/Your profile is private/)).toBeVisible();
  await expect(
    page.getByRole('row', { name: new RegExp(me.username) })
  ).toBeVisible();

  // Opt in from Settings; the switch saves on click.
  await page.goto('/settings');
  const toggle = page.getByRole('switch', { name: 'Public profile' });
  await expect(toggle).toHaveAttribute('aria-checked', 'false');
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-checked', 'true');

  res = await visitor.goto(`/u/${me.username}`);
  expect(res?.status()).toBe(200);
  await expect(visitor.getByText('1,234 XP')).toBeVisible();
  await peer.goto('/leaderboard');
  await expect(
    peer.getByRole('link', { name: new RegExp(`@${me.username}`) })
  ).toHaveAttribute('href', `/u/${me.username}`);
  await anon.close();
  await ctx.close();
});

test('legacy 6-character class codes still join', async ({ page }) => {
  const cls = await createPrivateCourse(`Legacy ${Date.now()}`);
  const code = `L${Math.floor(Math.random() * 1e5)
    .toString()
    .padStart(5, '0')}`;
  await admin.from('courses').update({ join_code: code }).eq('id', cls.id);
  const me = await student('legacy');
  await login(page, me.username);
  await page.goto('/courses');
  await page.getByLabel('Class code').fill(code);
  await page.getByRole('button', { name: 'Find class' }).click();
  await expect(page.getByText(cls.title)).toBeVisible();
  await page.getByRole('button', { name: 'Join class' }).click();
  await expect(page).toHaveURL(new RegExp(`/courses/${cls.slug}\\?joined=1$`), {
    timeout: 20_000,
  });
});

test('shell is role-aware: teachers see Teach, students do not', async ({
  page,
  browser,
}) => {
  const me = await student('navstu');
  await login(page, me.username);
  await page.goto('/dashboard');
  const nav = page.getByRole('navigation', { name: 'Main navigation' });
  for (const label of ['Dashboard', 'Courses', 'Sandbox', 'Leaderboard'])
    await expect(nav.getByRole('link', { name: label })).toBeVisible();
  await expect(nav.getByRole('link', { name: 'Teach' })).toHaveCount(0);

  const teacherName = uniqueUsername('navtch');
  await createUser(uniqueEmail('navtch'), {
    username: teacherName,
    account_type: 'teacher',
    onboarded: true,
  });
  const ctx = await browser.newContext();
  const tp = await ctx.newPage();
  await login(tp, teacherName);
  await tp.goto('/dashboard');
  const tnav = tp.getByRole('navigation', { name: 'Main navigation' });
  await expect(tnav.getByRole('link', { name: 'Teach' })).toBeVisible();
  await tnav.getByRole('link', { name: 'Teach' }).click();
  await expect(tp).toHaveURL(/\/teach$/);
  await ctx.close();
});
