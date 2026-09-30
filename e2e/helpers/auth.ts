import { expect, type Page } from '@playwright/test';
import { STRONG_PASSWORD } from './users';

/** Signs in through the real /login form. */
export async function login(
  page: Page,
  identifier: string,
  password = STRONG_PASSWORD
) {
  await page.goto('/login');
  await page.getByLabel('Email or username').fill(identifier);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page).not.toHaveURL(/\/login/);
}
