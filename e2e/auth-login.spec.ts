import { expect, test } from './fixtures';
import { login } from './helpers/auth';
import { countMessagesTo, latestCode } from './helpers/mailpit';
import {
  admin,
  createUser,
  STRONG_PASSWORD,
  uniqueEmail,
  uniqueUsername,
} from './helpers/users';

const GENERIC = 'Wrong email/username or password.';

async function onboardedUser(tag: string) {
  const email = uniqueEmail(tag);
  const username = uniqueUsername(tag.slice(0, 8));
  await createUser(email, {
    username,
    account_type: 'student',
    onboarded: true,
  });
  return { email, username };
}

async function attempt(
  page: import('@playwright/test').Page,
  identifier: string,
  password: string
) {
  await page.goto('/login');
  await page.getByLabel('Email or username').fill(identifier);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Sign in' }).click();
}

test('login by username and by email both work', async ({ page, browser }) => {
  const u = await onboardedUser('both');
  await login(page, u.username.toUpperCase()); // usernames are case-insensitive
  await expect(page).toHaveURL(/\/classes$/);

  const ctx = await browser.newContext();
  const p2 = await ctx.newPage();
  await login(p2, u.email);
  await expect(p2).toHaveURL(/\/classes$/);
  await ctx.close();
});

test('wrong username and wrong password show the same message', async ({
  page,
}) => {
  const u = await onboardedUser('same');
  await attempt(page, `nobody_${Date.now()}`.slice(0, 20), STRONG_PASSWORD);
  await expect(page.getByText(GENERIC)).toBeVisible();
  await attempt(page, u.username, 'wrong-password-123');
  await expect(page.getByText(GENERIC)).toBeVisible();
  await attempt(page, `nobody.${Date.now()}@test.local`, STRONG_PASSWORD);
  await expect(page.getByText(GENERIC)).toBeVisible();
});

test('5 failed logins per IP+identifier → cool-down message', async ({
  page,
}) => {
  const u = await onboardedUser('lock');
  for (let i = 0; i < 5; i++) {
    await attempt(page, u.username, `wrong-password-${i}`);
    await expect(page.getByText(GENERIC)).toBeVisible();
  }
  // Even the right password is refused during the cool-down.
  await attempt(page, u.username, STRONG_PASSWORD);
  await expect(page.getByText('Too many attempts')).toBeVisible();
  await expect(page).toHaveURL(/\/login/);
});

test('an unconfirmed account is sent to /verify with a fresh code', async ({
  page,
}) => {
  const email = uniqueEmail('unconfirmed');
  const { error } = await admin.auth.admin.createUser({
    email,
    password: STRONG_PASSWORD,
    email_confirm: false,
  });
  expect(error).toBeNull();
  const since = new Date();
  await attempt(page, email, STRONG_PASSWORD);
  await expect(page).toHaveURL(/\/verify\?resent=1$/);
  await expect(page.getByText("isn't confirmed yet")).toBeVisible();
  const code = await latestCode(email, since);
  await page.getByLabel('Digit 1 of 8').fill(code);
  await expect(page).toHaveURL(/\/onboarding$/, { timeout: 20_000 });
});

test('forgot → reset password end-to-end, then sign in with the new one', async ({
  page,
  browser,
}) => {
  const u = await onboardedUser('reset');
  const newPassword = 'amber-canyon-lantern-81';
  await page.goto('/login');
  await page.getByRole('link', { name: 'Forgot password?' }).click();
  await expect(page).toHaveURL(/\/forgot-password$/);
  await page.getByLabel('Email', { exact: true }).fill(u.email);
  const since = new Date();
  await page.getByRole('button', { name: 'Send reset code' }).click();
  await expect(page).toHaveURL(/\/reset-password\?sent=1$/);
  await expect(page.getByLabel('Email', { exact: true })).toHaveValue(u.email);

  const code = await latestCode(u.email, since);
  await page.getByLabel('Digit 1 of 8').fill(code);
  await page.getByLabel('New password', { exact: true }).fill(newPassword);
  await page.getByLabel('Confirm new password').fill(newPassword);
  await page.getByRole('button', { name: 'Set new password' }).click();
  await expect(page).toHaveURL(/\/classes$/, { timeout: 20_000 });

  const ctx = await browser.newContext();
  const p2 = await ctx.newPage();
  await attempt(p2, u.username, STRONG_PASSWORD);
  await expect(p2.getByText(GENERIC)).toBeVisible();
  await login(p2, u.username, newPassword);
  await expect(p2).toHaveURL(/\/classes$/);
  await ctx.close();
});

test('forgot password for an unknown email looks the same and sends nothing', async ({
  page,
}) => {
  const ghost = uniqueEmail('ghost');
  await page.goto('/forgot-password');
  await page.getByLabel('Email').fill(ghost);
  await page.getByRole('button', { name: 'Send reset code' }).click();
  await expect(page).toHaveURL(/\/reset-password\?sent=1$/);
  await expect(
    page.getByText('If an account exists for that email')
  ).toBeVisible();
  await page.waitForTimeout(1500);
  expect(await countMessagesTo(ghost)).toBe(0);
});

test('join-code guessing is limited to 10 failed tries per hour', async ({
  page,
}) => {
  const email = uniqueEmail('guesser');
  await createUser(email);
  await login(page, email);
  await page.getByText("I'm taking a class").click();
  await page.getByRole('button', { name: 'Continue' }).click();
  await page.getByLabel('Username').fill(uniqueUsername('guess'));
  await expect(page.getByText('Available')).toBeVisible();
  await page.getByRole('button', { name: 'Continue' }).click();

  const input = page.getByLabel('Class code');
  for (let i = 0; i < 10; i++) {
    await input.fill(
      `ZZZZ99${String(i).padStart(2, '0')}`
        .replace(/0/g, 'Q')
        .replace(/1/g, 'R')
    );
    await expect(
      page.getByText("That code doesn't match an open class")
    ).toBeVisible();
  }
  await input.fill('ZZZZWWWW');
  await expect(page.getByText('Too many wrong codes')).toBeVisible();
});
