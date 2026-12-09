import { test, expect, Page } from '@playwright/test';
import { PrismaClient } from '@prisma/client';

// AC-01.10: the seed password comes from the local .env, never from source.
const SEED_PASSWORD = process.env.SEED_DEFAULT_PASSWORD;
if (!SEED_PASSWORD) {
  throw new Error('SEED_DEFAULT_PASSWORD must be set in .env to run the E2E suite.');
}

// Test-only values built here (f-17 §4): not real credentials.
const ERIN_PASSWORD = ['erin', 'initial', 'e2e', 'pw'].join('-');
const SHORT_PASSWORD = 'e2e-'.padEnd(8, 's');
// Users this spec creates in the seeded dev database; removed before and after.
const CREATED_EMAILS = ['erin@example.test', 'frank@example.test'];

const prisma = new PrismaClient();

async function removeCreatedUsers(): Promise<void> {
  // Sessions cascade with the user; these users never get accounts or transactions.
  await prisma.user.deleteMany({ where: { email: { in: CREATED_EMAILS } } });
}

async function loginAs(page: Page, email: string, password: string): Promise<void> {
  await page.goto('/login');
  await page.fill('#email', email);
  await page.fill('#password', password);
  await page.click('button[type="submit"]');
}

async function loginAsAdmin(page: Page): Promise<void> {
  await loginAs(page, 'admin@example.test', SEED_PASSWORD!);
  await expect(page).toHaveURL(/\/admin\/users/);
}

async function openCreateDialog(page: Page) {
  await page.getByRole('button', { name: 'Create user' }).click();
  const dialog = page.getByRole('dialog', { name: 'Create user' });
  await expect(dialog).toBeVisible();
  return dialog;
}

async function expectNoHorizontalOverflow(page: Page): Promise<void> {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
}

test.describe('F-17 Administrator Creates a User (STS)', () => {
  test.beforeEach(async () => {
    await removeCreatedUsers();
  });

  test.afterAll(async () => {
    await removeCreatedUsers();
    await prisma.$disconnect();
  });

  test('TEST-17.7 (AC-17.7): the Administrator creates a user with inline validation; the new user logs in to an empty Dashboard that points to Accounts', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await loginAsAdmin(page);
    const dialog = await openCreateDialog(page);

    const email = dialog.getByLabel('Email');
    const displayName = dialog.getByLabel('Display name');
    const password = dialog.getByLabel('Initial password', { exact: true });
    const create = dialog.getByRole('button', { name: 'Create', exact: true });

    // Inline validation as the Administrator types; Create stays disabled.
    await email.fill('erin');
    await password.fill(SHORT_PASSWORD);
    await expect(dialog.getByText('Enter a valid email address')).toBeVisible();
    await expect(dialog.getByText('Password must be 12 to 128 characters')).toBeVisible();
    await expect(create).toBeDisabled();

    // The email check matches the server's: a one-letter top-level domain is refused before sending.
    await email.fill('erin@example.c');
    await expect(dialog.getByText('Enter a valid email address')).toBeVisible();
    await expect(create).toBeDisabled();

    // A password equal to the email is refused before sending.
    await email.fill('erin@example.test');
    await password.fill('Erin@example.test');
    await expect(dialog.getByText('Password must not be the email')).toBeVisible();
    await expect(create).toBeDisabled();

    // The Show/Hide toggle reveals and hides the password.
    await expect(password).toHaveAttribute('type', 'password');
    await dialog.getByRole('button', { name: 'Show' }).click();
    await expect(password).toHaveAttribute('type', 'text');
    await dialog.getByRole('button', { name: 'Hide' }).click();
    await expect(password).toHaveAttribute('type', 'password');

    // Corrected values clear the errors and enable Create.
    await displayName.fill('Erin');
    await password.fill(ERIN_PASSWORD);
    await expect(dialog.getByText('Enter a valid email address')).toHaveCount(0);
    await expect(dialog.getByText(/Password must/)).toHaveCount(0);
    await expect(create).toBeEnabled();

    const createRequest = page.waitForRequest(
      (req) => req.method() === 'POST' && req.url().endsWith('/api/v1/admin/users')
    );
    await create.click();
    expect((await createRequest).postDataJSON()).toEqual({
      email: 'erin@example.test',
      displayName: 'Erin',
      password: ERIN_PASSWORD,
    });

    // The dialog closes, the list refreshes with Erin as Active, and the hand-over message shows.
    await expect(dialog).toBeHidden();
    await expect(page.getByTestId('user-status-erin@example.test')).toHaveText('Active');
    await expect(page.getByRole('status').filter({ hasText: 'Erin was created.' })).toContainText(
      'Erin was created. Give them the initial password yourself; Pangtao does not send it.'
    );

    // Erin logs in with the initial password and lands on the empty Dashboard.
    await page.getByRole('button', { name: /log out/i }).click();
    await expect(page).toHaveURL(/\/login/);
    await loginAs(page, 'erin@example.test', ERIN_PASSWORD);
    await expect(page).toHaveURL(/^http:\/\/localhost:3000\/?$/);
    const empty = page.getByTestId('dashboard-no-accounts');
    await expect(empty).toBeVisible();
    await expect(empty.getByRole('link', { name: /accounts/i })).toHaveAttribute('href', '/accounts');
  });

  test('TEST-17.7 (AC-17.7): at 360 px the dialog fits the screen, and closing it clears the password', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 });
    await loginAsAdmin(page);
    await expect(page.getByRole('button', { name: 'Create user' })).toBeInViewport();
    const dialog = await openCreateDialog(page);

    const box = await dialog.boundingBox();
    expect(box).not.toBeNull();
    expect(box!.x).toBeGreaterThanOrEqual(0);
    expect(box!.x + box!.width).toBeLessThanOrEqual(360);
    for (const label of ['Email', 'Display name']) {
      await expect(dialog.getByLabel(label)).toBeInViewport({ ratio: 1 });
    }
    await expect(dialog.getByLabel('Initial password', { exact: true })).toBeInViewport({ ratio: 1 });
    await expect(dialog.getByRole('button', { name: 'Create', exact: true })).toBeInViewport({ ratio: 1 });
    await expect(dialog.getByRole('button', { name: 'Cancel' })).toBeInViewport({ ratio: 1 });
    await expectNoHorizontalOverflow(page);

    // f-17 §2.2: the password is not kept once the dialog closes.
    await dialog.getByLabel('Initial password', { exact: true }).fill(ERIN_PASSWORD);
    await dialog.getByRole('button', { name: 'Cancel' }).click();
    await expect(dialog).toBeHidden();
    const reopened = await openCreateDialog(page);
    await expect(reopened.getByLabel('Initial password', { exact: true })).toHaveValue('');
  });

  test('Contract §2.2: a duplicate email shows the 409 message under Email and keeps the dialog open', async ({ page }) => {
    await loginAsAdmin(page);
    const dialog = await openCreateDialog(page);

    await dialog.getByLabel('Email').fill('Alice@Example.test');
    await dialog.getByLabel('Display name').fill('Another Alice');
    await dialog.getByLabel('Initial password', { exact: true }).fill(ERIN_PASSWORD);
    await dialog.getByRole('button', { name: 'Create', exact: true }).click();

    await expect(dialog.getByText('A user with this email already exists.')).toBeVisible();
    await expect(dialog).toBeVisible();
    expect(await prisma.user.count({ where: { email: 'alice@example.test' } })).toBe(1);
  });

  test('Contract §2.2: a 401 from Create returns the Administrator to /login and saves nothing', async ({ page }) => {
    await loginAsAdmin(page);
    const dialog = await openCreateDialog(page);

    await dialog.getByLabel('Email').fill('frank@example.test');
    await dialog.getByLabel('Display name').fill('Frank');
    await dialog.getByLabel('Initial password', { exact: true }).fill(ERIN_PASSWORD);

    // The session ends while the dialog is open.
    const admin = await prisma.user.findUniqueOrThrow({ where: { email: 'admin@example.test' }, select: { id: true } });
    await prisma.session.deleteMany({ where: { userId: admin.id } });

    await dialog.getByRole('button', { name: 'Create', exact: true }).click();
    await expect(page).toHaveURL(/\/login/);
    expect(await prisma.user.count({ where: { email: 'frank@example.test' } })).toBe(0);
  });
});
