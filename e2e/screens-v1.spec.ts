import { expect, test } from './fixtures';
import { login } from './helpers/auth';
import { createUser, uniqueEmail, uniqueUsername } from './helpers/users';

/** V1 evidence: the Forge redesign at desktop and phone widths. */

const DIR = 'docs/verification/V1';

test.describe('landing', () => {
  test('desktop 1440: hero, story, teachers', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toContainText(
      'From slides'
    );
    await page.waitForTimeout(3500); // the hero sequence + first 3D frames
    await page.screenshot({ path: `${DIR}/01-landing-hero-1440.png` });
    await page
      .getByRole('heading', { name: 'One topic at a time, at your own pace.' })
      .scrollIntoViewIfNeeded();
    await page.waitForTimeout(800);
    await page.screenshot({ path: `${DIR}/02-landing-story-1440.png` });
    await page
      .getByRole('heading', { name: 'Practice, and get checked' })
      .scrollIntoViewIfNeeded();
    await page.waitForTimeout(800);
    await page.screenshot({ path: `${DIR}/03-landing-story-check-1440.png` });
    await page
      .getByRole('heading', {
        name: 'Drop in a lecture. Get a week of practice.',
      })
      .scrollIntoViewIfNeeded();
    await page.waitForTimeout(500);
    await page.screenshot({ path: `${DIR}/04-landing-teachers-1440.png` });
  });

  test('phone 375', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/');
    await page.waitForTimeout(3500);
    await page.screenshot({ path: `${DIR}/05-landing-375.png` });
    const scrollWidth = await page.evaluate(
      () => document.documentElement.scrollWidth
    );
    expect(scrollWidth).toBeLessThanOrEqual(375);
    await page.screenshot({
      path: `${DIR}/06-landing-375-full.png`,
      fullPage: true,
    });
  });

  test('reduced motion shows everything at rest', async ({ browser }) => {
    const context = await browser.newContext({
      reducedMotion: 'reduce',
      viewport: { width: 1440, height: 900 },
    });
    const page = await context.newPage();
    await page.goto('http://localhost:3100/');
    await page.waitForTimeout(2500);
    await expect(
      page.getByText('Runs in your browser. Nothing to install.')
    ).toBeVisible();
    await page.screenshot({ path: `${DIR}/07-landing-reduced-motion.png` });
    await context.close();
  });
});

test.describe('auth + onboarding', () => {
  test('login and signup, desktop and phone', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/login');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await page.waitForTimeout(400);
    await page.screenshot({ path: `${DIR}/10-login-1440.png` });
    await page.goto('/signup?role=teacher');
    await expect(
      page.getByRole('heading', { name: 'Set up your course' })
    ).toBeVisible();
    await page.screenshot({ path: `${DIR}/11-signup-teacher-1440.png` });
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/signup');
    await page.waitForTimeout(400);
    await page.screenshot({ path: `${DIR}/12-signup-375.png` });
    const scrollWidth = await page.evaluate(
      () => document.documentElement.scrollWidth
    );
    expect(scrollWidth).toBeLessThanOrEqual(375);
  });

  test('onboarding steps for a student', async ({ page }) => {
    const email = uniqueEmail('onb');
    await createUser(email);
    await login(page, email);
    await expect(page).toHaveURL(/\/onboarding/);
    await page.setViewportSize({ width: 1440, height: 900 });
    await expect(
      page.getByRole('heading', { name: 'Who are you here as?' })
    ).toBeVisible();
    await page.screenshot({ path: `${DIR}/13-onboarding-type.png` });
    await page.getByRole('button', { name: 'Continue' }).click();
    await page.getByLabel('Username').fill(uniqueUsername('onb'));
    await expect(page.getByText('Available.')).toBeVisible();
    await page.screenshot({ path: `${DIR}/14-onboarding-profile.png` });
    await page.getByRole('button', { name: 'Continue' }).click();
    await page.getByLabel('Class code').fill('ZZZZ2222');
    await expect(page.getByText("doesn't match an open class")).toBeVisible();
    await page.screenshot({ path: `${DIR}/15-onboarding-code-error.png` });
    await page.getByRole('button', { name: "I'll join later" }).click();
    await expect(page).toHaveURL(/\/classes$/, { timeout: 20_000 });
    await page.screenshot({ path: `${DIR}/16-shell-classes.png` });
    await page.goto('/settings');
    await expect(page.getByRole('heading', { name: 'Settings' })).toBeVisible();
    await page.screenshot({ path: `${DIR}/17-settings.png`, fullPage: true });
  });
});
