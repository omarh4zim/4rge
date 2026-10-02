/**
 * Phase-report screenshots (docs/verification/R2). Opt-in:
 *   SCREENSHOTS=R2 PW_CHANNEL=chrome pnpm exec playwright test e2e/screenshots.spec.ts
 */
import { expect, test, type Page } from '@playwright/test';
import { login } from './helpers/auth';
import { latestCode } from './helpers/mailpit';
import {
  createPrivateCourse,
  createPublicCourse,
  admin,
  createUser,
  STRONG_PASSWORD,
  uniqueEmail,
  uniqueUsername,
} from './helpers/users';

test.skip(
  process.env.SCREENSHOTS !== 'R2',
  'set SCREENSHOTS=R2 to capture the R2 report screenshots'
);
test.describe.configure({ mode: 'serial' });

const OUT = 'docs/verification/R2';
const SIZES = [
  { tag: '1440', width: 1440, height: 900 },
  { tag: '360', width: 360, height: 780 },
] as const;

async function shoot(page: Page, name: string) {
  await page.waitForTimeout(900); // let entry animations settle
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth
  );
  expect(overflow, `${name} scrolls horizontally`).toBe(false);
  const w = page.viewportSize()!.width;
  await page.screenshot({ path: `${OUT}/${name}-${w}.png`, fullPage: true });
}

for (const size of SIZES) {
  test.describe(`at ${size.tag}px`, () => {
    test.use({ viewport: { width: size.width, height: size.height } });

    test('auth screens and errors', async ({ page }) => {
      await page.goto('/login');
      await shoot(page, '01-login');
      await page.getByLabel('Email or username').fill('nobody_here');
      await page
        .getByLabel('Password', { exact: true })
        .fill('wrong-password-1');
      await page.getByRole('button', { name: 'Sign in' }).click();
      await expect(
        page.getByText('Wrong email/username or password.')
      ).toBeVisible();
      await shoot(page, '02-login-error');

      const u = uniqueUsername('lock');
      await createUser(uniqueEmail('lock'), {
        username: u,
        account_type: 'student',
        onboarded: true,
      });
      for (let i = 0; i < 6; i++) {
        await page.goto('/login');
        await page.getByLabel('Email or username').fill(u);
        await page
          .getByLabel('Password', { exact: true })
          .fill(`wrong-${i}-password`);
        await page.getByRole('button', { name: 'Sign in' }).click();
        await expect(page.getByText(/Wrong email|Too many/)).toBeVisible();
      }
      await expect(page.getByText('Too many attempts')).toBeVisible();
      await shoot(page, '03-login-rate-limited');

      await page.goto('/login?error=oauth');
      await shoot(page, '04-login-oauth-error');

      await page.goto('/signup');
      await shoot(page, '05-signup');
      await page.getByLabel('Email').fill('not-an-email');
      await page.getByLabel('Password', { exact: true }).fill('password12');
      await page.getByLabel('Confirm password').fill('nope');
      await page.getByLabel('Confirm password').blur();
      await page.getByLabel('Email').click();
      await shoot(page, '06-signup-inline-errors');

      const email = uniqueEmail('shot');
      await page.getByLabel('Email').fill(email);
      await page.getByLabel('Password', { exact: true }).fill(STRONG_PASSWORD);
      await page.getByLabel('Confirm password').fill(STRONG_PASSWORD);
      await page.getByLabel(/I agree/).check();
      await shoot(page, '07-signup-filled-strong');
      const since = new Date();
      await page.getByRole('button', { name: 'Create account' }).click();
      await expect(page).toHaveURL(/\/verify$/);
      await shoot(page, '08-verify');
      await page.getByLabel('Digit 1 of 8').fill('00000000');
      await expect(page.locator('#code-error')).toBeVisible();
      await shoot(page, '09-verify-wrong-code');
      await page
        .getByLabel('Digit 1 of 8')
        .fill(await latestCode(email, since));
      await expect(page).toHaveURL(/\/onboarding$/, { timeout: 20_000 });
      await shoot(page, '10-onboarding-type');

      await page.goto('/forgot-password');
      await shoot(page, '11-forgot');
    });

    test('verify without a pending sign-up, reset password', async ({
      browser,
    }) => {
      const ctx = await browser.newContext({
        viewport: { width: size.width, height: size.height },
      });
      const page = await ctx.newPage();
      await page.goto('/verify');
      await shoot(page, '12-verify-expired');
      await page.goto('/forgot-password');
      await page
        .getByLabel('Email', { exact: true })
        .fill(uniqueEmail('ghost'));
      await page.getByRole('button', { name: 'Send reset code' }).click();
      await expect(page).toHaveURL(/reset-password/);
      await shoot(page, '13-reset');
      await page.getByLabel('Digit 1 of 8').fill('12345678');
      await page
        .getByLabel('New password', { exact: true })
        .fill('amber-canyon-lantern-81');
      await page
        .getByLabel('Confirm new password')
        .fill('amber-canyon-lantern-81');
      await page.getByRole('button', { name: 'Set new password' }).click();
      await expect(page.locator('#code-error')).toBeVisible();
      await shoot(page, '14-reset-wrong-code');
      await ctx.close();
    });

    test('onboarding steps, dashboard, teach, settings, legal', async ({
      page,
    }) => {
      const course = await createPrivateCourse(
        'CSC 311 · Mobile Application Programming'
      );
      const taken = uniqueUsername('taken');
      await createUser(uniqueEmail('owner'), {
        username: taken,
        account_type: 'student',
        onboarded: true,
      });
      const email = uniqueEmail('onb');
      await createUser(email);
      await login(page, email);
      await page.getByText("I'm taking a class").click();
      await shoot(page, '15-onboarding-type-selected');
      await page.getByRole('button', { name: 'Continue' }).click();
      await page.getByLabel('Username').fill(taken);
      await expect(page.getByText('That username is taken.')).toBeVisible();
      await shoot(page, '16-onboarding-profile-taken');
      await page.getByLabel('Username').fill(uniqueUsername('stud'));
      await expect(page.getByText('Available')).toBeVisible();
      await page.getByLabel('Display name').fill('Test Student');
      await shoot(page, '17-onboarding-profile-ok');
      await page.getByRole('button', { name: 'Continue' }).click();
      await page.getByLabel('Class code').fill('ZZZZ9QRS');
      await expect(
        page.getByText('No open class uses that code')
      ).toBeVisible();
      await shoot(page, '18-onboarding-code-wrong');
      await page.getByLabel('Class code').fill(course.code);
      await expect(page.getByText("You're about to join")).toBeVisible();
      await shoot(page, '19-onboarding-code-preview');
      await page.getByRole('button', { name: 'Join and finish' }).click();
      await expect(page).toHaveURL(/\/dashboard$/, { timeout: 20_000 });
      await shoot(page, '20-dashboard-your-courses');
      await page.goto('/settings');
      await shoot(page, '21-settings-account');
      await page.goto('/terms');
      await shoot(page, '22-terms');
      await page.goto('/privacy');
      await shoot(page, '23-privacy');
    });

    test('teacher onboarding step and /teach', async ({ page }) => {
      const email = uniqueEmail('tch');
      await createUser(email);
      await login(page, email);
      await page.getByText('I teach a class').click();
      await page.getByRole('button', { name: 'Continue' }).click();
      await page.getByLabel('Username').fill(uniqueUsername('prof'));
      await page.getByLabel('Institution').fill('Test University');
      await expect(page.getByText('Available')).toBeVisible();
      await shoot(page, '24-onboarding-teacher-profile');
      await page.getByRole('button', { name: 'Continue' }).click();
      await shoot(page, '25-onboarding-teacher-first-move');
      await page
        .getByRole('button', { name: 'Create your first course' })
        .click();
      await expect(page).toHaveURL(/\/teach$/, { timeout: 20_000 });
      await shoot(page, '26-teach-placeholder');
    });
  });
}

test.describe('at 375px', () => {
  test.use({ viewport: { width: 375, height: 812 } });
  test('key screens', async ({ page }) => {
    await page.goto('/login');
    await shoot(page, '27-login');
    await page.goto('/signup');
    await shoot(page, '28-signup');
    const email = uniqueEmail('w375');
    await createUser(email);
    await login(page, email);
    await expect(page).toHaveURL(/\/onboarding$/);
    await shoot(page, '29-onboarding');
  });
});

for (const size of SIZES) {
  test.describe(`more states at ${size.tag}px`, () => {
    test.use({ viewport: { width: size.width, height: size.height } });

    test('self-learner course pick', async ({ page }) => {
      const title = 'Dart & Flutter Foundations';
      const course = await createPublicCourse(title);
      const email = uniqueEmail('selfshot');
      await createUser(email);
      await login(page, email);
      await page.getByText("I'm learning on my own").click();
      await page.getByRole('button', { name: 'Continue' }).click();
      await page.getByLabel('Username').fill(uniqueUsername('self'));
      await expect(page.getByText('Available')).toBeVisible();
      await page.getByRole('button', { name: 'Continue' }).click();
      await page.getByText(title).click();
      await shoot(page, '30-onboarding-self-learner-pick');
      await admin.from('courses').delete().eq('id', course.id); // one course per shot
    });

    test('settings error states', async ({ page }) => {
      const username = uniqueUsername('seterr');
      await createUser(uniqueEmail('seterr'), {
        username,
        account_type: 'student',
        onboarded: true,
      });
      await login(page, username);
      await page.goto('/settings');
      const pw = page.getByRole('region', { name: 'Password' });
      await pw.getByLabel('Current password').fill('not-my-password-1');
      await pw
        .getByLabel('New password', { exact: true })
        .fill('copper-meadow-signal-62');
      await pw
        .getByLabel('Confirm new password')
        .fill('copper-meadow-signal-62');
      await pw.getByRole('button', { name: 'Change password' }).click();
      await expect(
        pw.getByText("That isn't your current password.")
      ).toBeVisible();
      const un = page.getByRole('region', { name: 'Username' });
      await un.getByLabel('Username').fill('admin');
      await un.getByRole('button', { name: 'Change username' }).click();
      await expect(un.getByText(/reserved|isn.t allowed/)).toBeVisible();
      const del = page.getByRole('region', { name: 'Delete account' });
      await del.getByLabel(/to confirm/).fill('wrong-name');
      await shoot(page, '31-settings-errors');
    });
  });
}
