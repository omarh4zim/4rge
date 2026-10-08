import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';
import { login } from './helpers/auth';
import { latestCode } from './helpers/mailpit';
import {
  admin,
  ageSessions,
  createUser,
  STRONG_PASSWORD,
  uniqueEmail,
  uniqueUsername,
} from './helpers/users';

async function signedInStudent(page: Page, tag: string) {
  const email = uniqueEmail(tag);
  const username = uniqueUsername(tag.slice(0, 8));
  const user = await createUser(email, {
    username,
    account_type: 'student',
    onboarded: true,
  });
  await login(page, username);
  await page.goto('/settings');
  return { email, username, id: user.id };
}

test('change password: current password required, then the new one works', async ({
  page,
  browser,
}) => {
  const u = await signedInStudent(page, 'pw');
  const card = page.getByRole('region', { name: 'Password' });
  const next = 'copper-meadow-signal-62';
  await card.getByLabel('Current password').fill('not-my-password-1');
  await card.getByLabel('New password', { exact: true }).fill(next);
  await card.getByLabel('Confirm new password').fill(next);
  await card.getByRole('button', { name: 'Change password' }).click();
  await expect(
    card.getByText("That isn't your current password.")
  ).toBeVisible();

  await card.getByLabel('Current password').fill(STRONG_PASSWORD);
  await card.getByRole('button', { name: 'Change password' }).click();
  await expect(card.getByText('Password changed.')).toBeVisible();

  const ctx = await browser.newContext();
  const p2 = await ctx.newPage();
  await login(p2, u.username, next);
  await expect(p2).toHaveURL(/\/classes$/);
  await ctx.close();
});

test('username: first change allowed, second within 30 days refused', async ({
  page,
}) => {
  await signedInStudent(page, 'rename');
  const card = page.getByRole('region', { name: 'Username' });
  const first = uniqueUsername('renamed');
  await card.getByLabel('Username').fill(first);
  await card.getByRole('button', { name: 'Change username' }).click();
  await expect(card.getByText(`You're now @${first}.`)).toBeVisible();
  await page.reload();
  await expect(card.getByLabel('Username')).toBeDisabled();
  await expect(card.getByText(/You can change it again on/)).toBeVisible();
});

test('account type: student → teacher (with confirmation) unlocks /teach', async ({
  page,
}) => {
  await signedInStudent(page, 'type');
  const card = page.getByRole('region', { name: 'Account type' });
  await card.getByLabel('Teacher').check();
  await card.getByRole('button', { name: 'Save account type' }).click();
  await expect(
    card.getByText("doesn't give access to anyone else's classes")
  ).toBeVisible();
  await card.getByRole('button', { name: 'Yes, make me a Teacher' }).click();
  await expect(card.getByText('Account type updated.')).toBeVisible();
  await page.goto('/teach');
  await expect(page).toHaveURL(/\/teach$/);
});

test('change email with codes from both addresses', async ({ page }) => {
  const u = await signedInStudent(page, 'email');
  const newEmail = uniqueEmail('newaddr');
  const card = page.getByRole('region', { name: 'Email' });
  await card.getByLabel('New email').fill(newEmail);
  const since = new Date();
  await card.getByRole('button', { name: 'Change email' }).click();
  await expect(card.getByText(`Code sent to ${newEmail}`)).toBeVisible();

  const [currentCode, newCode] = await Promise.all([
    latestCode(u.email, since),
    latestCode(newEmail, since),
  ]);
  await card
    .getByRole('group', { name: 'Code from current email' })
    .getByLabel('Digit 1 of 8')
    .fill(currentCode);
  await card
    .getByRole('group', { name: 'Code from new email' })
    .getByLabel('Digit 1 of 8')
    .fill(newCode);
  await card.getByRole('button', { name: 'Confirm new email' }).click();
  await expect(card.getByText(`Your email is now ${newEmail}.`)).toBeVisible();

  const { data } = await admin.auth.admin.getUserById(u.id);
  expect(data.user?.email).toBe(newEmail);
});

test('export my data returns my own JSON', async ({ page }) => {
  const u = await signedInStudent(page, 'export');
  const res = await page.request.get('/api/account/export');
  expect(res.status()).toBe(200);
  expect(res.headers()['content-disposition']).toContain('attachment');
  const body = await res.json();
  expect(body.account.email).toBe(u.email);
  expect(body.profile.username).toBe(u.username);
  expect(body.profile.is_admin).toBe(false);
});

test('export requires a session', async ({ request }) => {
  const res = await request.get('/api/account/export');
  expect(res.status()).toBe(401);
});

test('delete account: type the username, then the account is gone', async ({
  page,
}) => {
  const u = await signedInStudent(page, 'delete');
  const card = page.getByRole('region', { name: 'Delete account' });
  const button = card.getByRole('button', { name: 'Delete my account' });
  await expect(button).toBeDisabled();
  await card.getByLabel(`Type ${u.username} to confirm`).fill(u.username);
  await expect(button).toBeDisabled(); // password still missing
  await card.getByLabel('Your password').fill('not-my-password-1');
  await button.click();
  await expect(card.getByText("That isn't your password.")).toBeVisible();
  expect((await admin.auth.admin.getUserById(u.id)).data.user).not.toBeNull();

  await card.getByLabel('Your password').fill(STRONG_PASSWORD);
  await button.click();
  await expect(page).toHaveURL(/\/\?deleted=1$/, { timeout: 20_000 });
  const { data } = await admin.auth.admin.getUserById(u.id);
  expect(data.user).toBeNull();
});

test('sign out everywhere ends the session', async ({ page }) => {
  await signedInStudent(page, 'signout');
  await page.getByRole('button', { name: 'Sign out everywhere' }).click();
  await expect(page).toHaveURL(/\/login$/);
  await page.goto('/classes');
  await expect(page).toHaveURL(/\/login\?next=%2Fclasses$/);
});

test('secure password change: an old session must confirm with an emailed code', async ({
  page,
  browser,
}) => {
  const u = await signedInStudent(page, 'reauth');
  // Make this session look 2 days old (local stack only), so Supabase's
  // secure_password_change demands reauthentication.
  ageSessions(u.id, '2 days');
  const card = page.getByRole('region', { name: 'Password' });
  const next = 'harbor-quiet-pixel-58';
  await card.getByLabel('Current password').fill(STRONG_PASSWORD);
  await card.getByLabel('New password', { exact: true }).fill(next);
  await card.getByLabel('Confirm new password').fill(next);
  const since = new Date();
  await card.getByRole('button', { name: 'Change password' }).click();
  await expect(card.getByText("confirm it's you")).toBeVisible();

  const code = await latestCode(u.email, since);
  await card
    .getByRole('group', { name: 'Confirmation code' })
    .getByLabel('Digit 1 of 8')
    .fill('00000000');
  await card.getByRole('button', { name: 'Change password' }).click();
  await expect(card.getByText("That code didn't work.")).toBeVisible();

  await card
    .getByRole('group', { name: 'Confirmation code' })
    .getByLabel('Digit 1 of 8')
    .fill(code);
  await card.getByRole('button', { name: 'Change password' }).click();
  await expect(card.getByText('Password changed.')).toBeVisible();

  const ctx = await browser.newContext();
  const p2 = await ctx.newPage();
  await login(p2, u.username, next);
  await expect(p2).toHaveURL(/\/classes$/);
  await ctx.close();
});
