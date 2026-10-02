/**
 * R3 phase-report screenshots (docs/verification/R3). Opt-in:
 *   SCREENSHOTS=R3 PW_CHANNEL=chrome pnpm exec playwright test e2e/screenshots-r3.spec.ts
 */
import { expect, test, type Page } from '@playwright/test';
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

test.skip(
  process.env.SCREENSHOTS !== 'R3',
  'set SCREENSHOTS=R3 to capture the R3 report screenshots'
);
test.describe.configure({ mode: 'serial' });
// One long walk through ~25 pages per size; the suite default is 60 s.
test.setTimeout(300_000);

const OUT = 'docs/verification/R3';
const SIZES = [
  { tag: '1440', width: 1440, height: 900 },
  { tag: '360', width: 360, height: 780 },
] as const;

async function shoot(page: Page, name: string, fullPage = true) {
  await page.waitForTimeout(900); // let entry animations settle
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth
  );
  expect(overflow, `${name} scrolls horizontally`).toBe(false);
  const w = page.viewportSize()!.width;
  await page.screenshot({ path: `${OUT}/${name}-${w}.png`, fullPage });
}

async function learner(tag: string) {
  const username = uniqueUsername(tag);
  const user = await createUser(uniqueEmail(tag), {
    username,
    account_type: 'student',
    display_name: 'Sam Student',
    onboarded: true,
  });
  return { username, user };
}

for (const size of SIZES) {
  test.describe(`at ${size.tag}px`, () => {
    test.use({ viewport: { width: size.width, height: size.height } });

    test('learner screens', async ({ page, browser }) => {
      const pub = await createPublicCourse('Dart & Flutter Foundations');
      await admin
        .from('courses')
        .update({
          description:
            'Start from zero: variables, functions, then your first widgets.',
          cover_color: '#00F0FF',
        })
        .eq('id', pub.id);
      const pubItems = await addCourseContent(pub.id, pub.owner.id);
      const cls = await createPrivateCourse('Mobile Application Programming');
      await admin
        .from('courses')
        .update({
          code_label: 'CS 101',
          term: 'Fall 2026',
          cover_color: '#FF0055',
        })
        .eq('id', cls.id);
      const clsItems = await addCourseContent(cls.id, cls.teacher.id);

      // Signed out.
      const anon = await browser.newContext({
        viewport: { width: size.width, height: size.height },
      });
      const ap = await anon.newPage();
      await ap.goto('/courses');
      await shoot(ap, '01-catalog-signed-out');

      // Empty dashboard for a brand-new student.
      const me = await learner('shot');
      await login(page, me.username);
      await page.goto('/dashboard');
      await shoot(page, '02-dashboard-empty');

      // Catalog: join preview, wrong code.
      await page.goto('/courses');
      await page.getByLabel('Class code').fill('ZZZZ9QRS');
      await page.getByRole('button', { name: 'Find class' }).click();
      await expect(
        page.getByText('No open class uses that code')
      ).toBeVisible();
      await shoot(page, '03-catalog-wrong-code');
      await page.getByLabel('Class code').fill(cls.code);
      await page.getByRole('button', { name: 'Find class' }).click();
      await expect(page.getByText("You're about to join")).toBeVisible();
      await shoot(page, '04-catalog-join-preview');
      await page.getByRole('button', { name: 'Join class' }).click();
      await expect(page).toHaveURL(/joined=1/, { timeout: 20_000 });
      await shoot(page, '05-course-joined');

      // Enroll in the public course too, read a lesson, pass the quiz.
      await page.goto('/courses');
      await page
        .getByRole('button', { name: `Enroll in ${pub.title}` })
        .click();
      await expect(page).toHaveURL(/\/courses\/e2e-pub-/, { timeout: 20_000 });
      await shoot(page, '06-course-preview-enrolled');
      await page.goto(`/courses/${pub.slug}/items/${pubItems.lesson}`);
      await shoot(page, '07-lesson');
      await page.getByRole('button', { name: 'Mark as read' }).click();
      await expect(page.getByText('Read · +2 XP')).toBeVisible();
      await shoot(page, '08-lesson-read');
      await page.goto(`/courses/${pub.slug}/items/${pubItems.quiz}`);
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
      await shoot(page, '09-quiz-failed');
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
      await shoot(page, '10-quiz-passed');
      await page.goto(`/courses/${pub.slug}/items/${pubItems.material}`);
      await shoot(page, '11-material-pdf');
      await page.goto(`/courses/${pub.slug}/items/${pubItems.quest}`);
      await expect(page.locator('.monaco-editor').first()).toBeVisible({
        timeout: 30_000,
      });
      await shoot(page, '12-quest-workspace', false);
      await page.goto(`/courses/${pub.slug}/items/${pubItems.practice}`);
      await expect(page.locator('.monaco-editor').first()).toBeVisible({
        timeout: 30_000,
      });
      await shoot(page, '13-practice-workspace', false);

      // Class course with announcement, live session, notification.
      await admin.from('course_announcements').insert({
        course_id: cls.id,
        author_id: cls.teacher.id,
        body_md:
          '**Lab 2 is posted.** Bring a laptop on Thursday, we start with `StatelessWidget`.',
      });
      await admin.from('live_sessions').insert({
        course_id: cls.id,
        host_id: cls.teacher.id,
        title: 'Week 1 live coding',
      });
      await admin.from('notifications').insert({
        user_id: me.user.id,
        kind: 'announcement',
        payload: { course_title: cls.title, course_slug: cls.slug },
      });
      await page.goto(`/courses/${cls.slug}`);
      await shoot(page, '14-course-path-live');
      await page.goto(`/courses/${cls.slug}?tab=announcements`);
      await shoot(page, '15-course-announcements');
      await page.goto(`/courses/${cls.slug}?tab=leaderboard`);
      await shoot(page, '16-course-leaderboard');
      await admin
        .from('courses')
        .update({ leaderboard_hidden: true })
        .eq('id', cls.id);
      await page.goto(`/courses/${cls.slug}?tab=leaderboard`);
      await shoot(page, '17-course-leaderboard-hidden');

      await page.goto('/dashboard');
      await shoot(page, '18-dashboard-two-courses');
      await page.getByRole('button', { name: /Notifications/ }).click();
      await expect(
        page.getByRole('dialog', { name: 'Notifications' })
      ).toBeVisible();
      await shoot(page, '19-shell-notifications', false);
      await page.keyboard.press('Escape');

      await page.goto('/leaderboard');
      await shoot(page, '20-leaderboard-global');
      await page.goto('/leaderboard?board=week');
      await shoot(page, '21-leaderboard-weekly');

      // Public profiles are opt-in (doc 04): private first, then the toggle.
      await page.goto(`/u/${me.username}`);
      await shoot(page, '34-profile-private-owner');
      await page.goto('/settings');
      const toggle = page.getByRole('switch', { name: 'Public profile' });
      await shoot(page, '35-settings-profile-private');
      await toggle.click();
      await expect(toggle).toHaveAttribute('aria-checked', 'true');
      await shoot(page, '36-settings-profile-public');
      await ap.goto(`/u/${me.username}`);
      await shoot(ap, '22-profile-signed-out');

      const missing = await page.goto(`/courses/${clsItems.locked}`);
      expect(missing?.status()).toBe(404);
      await shoot(page, '23-not-found');

      await page.goto('/sandbox');
      await shoot(page, '24-sandbox-placeholder');
      if (size.width < 1024) {
        await page.getByRole('button', { name: 'Open navigation' }).click();
        await shoot(page, '25-nav-drawer', false);
      }
      await anon.close();
      // Leave nothing live, and keep the next size's catalog to one card.
      await admin
        .from('live_sessions')
        .update({ status: 'ended' })
        .eq('course_id', cls.id);
      await admin
        .from('courses')
        .update({ status: 'archived' })
        .eq('id', pub.id);
    });
  });
}

test.describe('at 375px', () => {
  test.use({ viewport: { width: 375, height: 812 } });
  test('key learner screens', async ({ page }) => {
    const cls = await createPrivateCourse('Intro to Flutter');
    const items = await addCourseContent(cls.id, cls.teacher.id);
    const me = await learner('w375');
    await admin
      .from('enrollments')
      .insert({ user_id: me.user.id, course_id: cls.id });
    await login(page, me.username);
    await page.goto('/courses');
    await shoot(page, '26-catalog');
    await page.goto('/dashboard');
    await shoot(page, '27-dashboard');
    await page.goto(`/courses/${cls.slug}`);
    await shoot(page, '28-course-path');
    await page.goto(`/courses/${cls.slug}/items/${items.lesson}`);
    await shoot(page, '29-lesson');
  });
});

test.describe('teacher shell at 1440px', () => {
  test.use({ viewport: { width: 1440, height: 900 } });
  test('teacher sees Teach', async ({ page }) => {
    const username = uniqueUsername('shottch');
    await createUser(uniqueEmail('shottch'), {
      username,
      account_type: 'teacher',
      display_name: 'Dr. Rivera',
      onboarded: true,
    });
    await login(page, username);
    await page.goto('/teach');
    await expect(
      page
        .getByRole('navigation', { name: 'Main navigation' })
        .getByRole('link', { name: 'Teach' })
    ).toHaveAttribute('aria-current', 'page');
    await shoot(page, '30-teacher-shell-teach');
  });
});
