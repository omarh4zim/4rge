import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';
import { latestCode } from './helpers/mailpit';
import { STRONG_PASSWORD, uniqueEmail } from './helpers/users';

async function fillSignup(page: Page, email: string) {
  await page.goto('/signup');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password', { exact: true }).fill(STRONG_PASSWORD);
  await page.getByLabel('Confirm password').fill(STRONG_PASSWORD);
  await page.getByLabel(/I agree/).check();
}

test('email sign-up → 8-digit code → onboarding', async ({ page }) => {
  const email = uniqueEmail('signup');
  await fillSignup(page, email);
  const sentAt = new Date();
  await page.getByRole('button', { name: 'Create account' }).click();

  await expect(page).toHaveURL(/\/verify$/);
  await expect(page.getByText(email)).toBeVisible();

  const code = await latestCode(email, sentAt);
  // Filling one box spreads the code across all six (like OS autofill).
  await page.getByLabel('Digit 1 of 8').fill(code);
  await expect(page).toHaveURL(/\/onboarding$/, { timeout: 20_000 });
});

test('a wrong code shows a helpful error and keeps you on /verify', async ({
  page,
}) => {
  await fillSignup(page, uniqueEmail('badcode'));
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page).toHaveURL(/\/verify$/);

  await page.getByLabel('Digit 1 of 8').fill('00000000');
  await expect(page.locator('#code-error')).toContainText('didn');
  await expect(page).toHaveURL(/\/verify$/);
});

test('sign-up validates inline: email, mismatch, terms, weak password', async ({
  page,
}) => {
  await page.goto('/signup');
  await page.getByLabel('Email').fill('not-an-email');
  await page.getByLabel('Password', { exact: true }).fill('password12');
  await page.getByLabel('Confirm password').fill('different-thing');
  await page.getByLabel('Confirm password').blur();
  await expect(page.getByText('Enter a valid email')).toBeVisible();
  await expect(page.locator('#confirm-error')).toBeVisible();

  await page.getByLabel('Email').fill(uniqueEmail('weak'));
  await page.getByLabel('Confirm password').fill('password12');
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page.getByText('Please accept the Terms')).toBeVisible();

  await page.getByLabel(/I agree/).check();
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page.getByText(/Too easy to guess/)).toBeVisible();
  await expect(page).toHaveURL(/\/signup$/);
});
