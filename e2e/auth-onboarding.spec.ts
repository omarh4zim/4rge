import { expect, test } from '@playwright/test';
import { login } from './helpers/auth';
import {
  createPrivateCourse,
  createPublicCourse,
  createUser,
  uniqueEmail,
  uniqueUsername,
} from './helpers/users';

test('a new account can’t reach the app before onboarding', async ({
  page,
}) => {
  const email = uniqueEmail('gate');
  await createUser(email);
  await login(page, email);
  await expect(page).toHaveURL(/\/onboarding$/);
  for (const path of ['/dashboard', '/settings', '/leaderboard', '/teach']) {
    await page.goto(path);
    await expect(page).toHaveURL(/\/onboarding$/);
  }
});

test('student: onboarding with a class code → dashboard shows the course', async ({
  page,
}) => {
  const course = await createPrivateCourse(`CSC 311 e2e ${Date.now()}`);
  const email = uniqueEmail('student');
  await createUser(email);
  await login(page, email);

  await expect(
    page.getByRole('heading', { name: 'Who are you?' })
  ).toBeVisible();
  await page.getByText("I'm taking a class").click();
  await page.getByRole('button', { name: 'Continue' }).click();

  // Username is pre-suggested from the email.
  await expect(page.getByLabel('Username')).toHaveValue(/^e2e_student/);
  const username = uniqueUsername('stud');
  await page.getByLabel('Username').fill(username);
  await expect(page.getByText('Available')).toBeVisible();
  await page.getByLabel('Display name').fill('Test Student');
  await page.getByRole('button', { name: 'Continue' }).click();

  await page.getByLabel('Class code').fill(course.code.toLowerCase());
  await expect(page.getByText("You're about to join")).toBeVisible();
  await expect(page.getByText(course.title)).toBeVisible();
  await expect(page.getByText('with Dr. Test')).toBeVisible();
  await page.getByRole('button', { name: 'Join and finish' }).click();

  await expect(page).toHaveURL(/\/dashboard$/, { timeout: 20_000 });
  await expect(
    page.getByRole('region', { name: 'Your courses' }).getByText(course.title)
  ).toBeVisible();
});

test('student: a wrong code is explained and nothing is joined', async ({
  page,
}) => {
  const email = uniqueEmail('wrongcode');
  await createUser(email);
  await login(page, email);
  await page.getByText("I'm taking a class").click();
  await page.getByRole('button', { name: 'Continue' }).click();
  await page.getByLabel('Username').fill(uniqueUsername('wc'));
  await expect(page.getByText('Available')).toBeVisible();
  await page.getByRole('button', { name: 'Continue' }).click();
  await page.getByLabel('Class code').fill('ZZZZ9999');
  await expect(page.getByText('No open class uses that code')).toBeVisible();
  await expect(
    page.getByRole('button', { name: 'Join and finish' })
  ).toBeDisabled();
});

test('taken username shows available suggestions', async ({ page }) => {
  const taken = uniqueUsername('taken');
  await createUser(uniqueEmail('owner'), {
    username: taken,
    account_type: 'student',
    onboarded: true,
  });
  const email = uniqueEmail('suggest');
  await createUser(email);
  await login(page, email);
  await page.getByText("I'm learning on my own").click();
  await page.getByRole('button', { name: 'Continue' }).click();
  await page.getByLabel('Username').fill(taken);
  await expect(page.getByText('That username is taken.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Continue' })).toBeDisabled();
  const suggestion = page
    .getByRole('button', { name: new RegExp(`^${taken.slice(0, 10)}`) })
    .first();
  await suggestion.click();
  await expect(page.getByText('Available')).toBeVisible();
});

test('self-learner: pick a public course → dashboard', async ({ page }) => {
  const course = await createPublicCourse(`Foundations e2e ${Date.now()}`);
  const email = uniqueEmail('self');
  await createUser(email);
  await login(page, email);
  await page.getByText("I'm learning on my own").click();
  await page.getByRole('button', { name: 'Continue' }).click();
  await page.getByLabel('Username').fill(uniqueUsername('self'));
  await expect(page.getByText('Available')).toBeVisible();
  await page.getByRole('button', { name: 'Continue' }).click();
  await page.getByText(course.title).click();
  await page.getByRole('button', { name: 'Start this course' }).click();
  await expect(page).toHaveURL(/\/dashboard$/, { timeout: 20_000 });
  await expect(
    page.getByRole('region', { name: 'Your courses' }).getByText(course.title)
  ).toBeVisible();
});

test('teacher: onboarding lands on /teach; a student is bounced from /teach', async ({
  page,
  browser,
}) => {
  const email = uniqueEmail('newteacher');
  await createUser(email);
  await login(page, email);
  await page.getByText('I teach a class').click();
  await page.getByRole('button', { name: 'Continue' }).click();
  await page.getByLabel('Username').fill(uniqueUsername('prof'));
  await expect(page.getByLabel('Institution')).toBeVisible();
  await page.getByLabel('Institution').fill('Test University');
  await expect(page.getByText('Available')).toBeVisible();
  await page.getByRole('button', { name: 'Continue' }).click();
  await page.getByRole('button', { name: 'Create your first course' }).click();
  await expect(page).toHaveURL(/\/teach$/, { timeout: 20_000 });

  const studentEmail = uniqueEmail('nosy');
  await createUser(studentEmail, {
    username: uniqueUsername('nosy'),
    account_type: 'student',
    onboarded: true,
  });
  const ctx = await browser.newContext();
  const other = await ctx.newPage();
  await login(other, studentEmail);
  await other.goto('/teach');
  await expect(other).toHaveURL(/\/dashboard$/);
  await ctx.close();
});
