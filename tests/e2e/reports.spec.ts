import { test, expect, Page } from '@playwright/test';
import { PrismaClient } from '@prisma/client';
import { bangkokDate, insertSearchLedger } from '../helpers/ledger.helper';

const SEED_PASSWORD = process.env.SEED_DEFAULT_PASSWORD;
if (!SEED_PASSWORD) {
  throw new Error('SEED_DEFAULT_PASSWORD must be set in .env to run the E2E suite.');
}

const SEEDED_NAMES = [
  'Wallet',
  'Bank Account',
  'Credit Card',
  'Salary',
  'Interest Earned',
  'Dining',
  'Groceries',
  'Electricity',
  'Telecom',
];

const prisma = new PrismaClient();

async function loginAs(page: Page, email: string): Promise<void> {
  await page.goto('/login');
  await page.fill('#email', email);
  await page.fill('#password', SEED_PASSWORD!);
  await page.click('button[type="submit"]');
  await expect(page).toHaveURL(/^http:\/\/localhost:3000\/?$/);
}

async function userIdByEmail(email: string): Promise<string> {
  const user = await prisma.user.findUnique({ where: { email }, select: { id: true } });
  if (!user) {
    throw new Error('Seed the development database before running E2E: npm run db:seed');
  }
  return user.id;
}

async function resetLedgers(): Promise<{ aliceId: string; bobId: string }> {
  const aliceId = await userIdByEmail('alice@example.test');
  const bobId = await userIdByEmail('bob@example.test');
  for (const userId of [aliceId, bobId]) {
    await prisma.transaction.deleteMany({ where: { userId } });
    await prisma.account.deleteMany({ where: { userId, name: { notIn: SEEDED_NAMES } } });
    await prisma.account.updateMany({ where: { userId }, data: { isArchived: false } });
  }
  return { aliceId, bobId };
}

async function expectNoHorizontalOverflow(page: Page): Promise<void> {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
}

/** `1,200.00 ฿` → 120000 satang (digits only; test-side parsing of displayed money). */
function displayedSatang(text: string): number {
  return Number(text.replace(/[^\d]/g, ''));
}

async function setCategoryRange(page: Page, from: string, to: string): Promise<void> {
  await page.getByTestId('reports-from').fill(from);
  await page.getByTestId('reports-to').fill(to);
}

test.describe('F-16 Category Summary and Monthly Report (STS)', () => {
  let aliceId: string;
  let bobId: string;

  test.beforeEach(async () => {
    ({ aliceId, bobId } = await resetLedgers());
  });

  test.afterAll(async () => {
    await resetLedgers();
    await prisma.$disconnect();
  });

  test('TEST-16.8 (AC-16.8): category table with text percentages and bars, monthly table, and updates after a new Payment without a reload', async ({
    page,
  }) => {
    await insertSearchLedger(aliceId, bobId);
    await loginAs(page, 'alice@example.test');
    await page.getByTestId('nav-reports').click();
    await expect(page).toHaveURL(/\/reports$/);
    await expect(page.getByRole('heading', { name: 'Spending by category' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Monthly report' })).toBeVisible();

    await setCategoryRange(page, bangkokDate(-30), bangkokDate(0));
    const rows = page.getByTestId('category-row');
    await expect(rows).toHaveCount(2);
    await expect(rows.nth(0)).toContainText('Dining');
    await expect(rows.nth(0).getByTestId('category-amount')).toHaveText('700.00 ฿');
    await expect(rows.nth(0).getByTestId('category-share')).toHaveText('58.33%');
    await expect(rows.nth(0).getByRole('meter')).toHaveAttribute('aria-valuetext', '58.33%');
    await expect(rows.nth(1)).toContainText('Groceries');
    await expect(rows.nth(1).getByTestId('category-share')).toHaveText('41.67%');
    await expect(page.getByTestId('category-total')).toHaveText('1,200.00 ฿');

    const today = bangkokDate(0);
    const monthIndex = Number(today.slice(5, 7)) - 1;
    const monthRows = page.getByTestId('month-row');
    await expect(monthRows).toHaveCount(12);
    const expenseBefore = displayedSatang(await monthRows.nth(monthIndex).getByTestId('month-expense').innerText());

    // Record a Payment elsewhere in the app (client-side navigation only), then come back.
    await page.evaluate(() => {
      (window as unknown as { __noReload: boolean }).__noReload = true;
    });
    await page.getByTestId('nav-history').click();
    await page.getByRole('link', { name: 'Record transaction' }).click();
    await page.getByTestId('payment-source').selectOption({ label: 'Bank Account' });
    await page.getByTestId('payment-total').fill('100.00');
    await page.getByTestId('line-target-0').selectOption({ label: 'Groceries' });
    await page.getByTestId('line-amount-0').fill('100.00');
    await page.getByTestId('payment-submit').click();
    // A new (not duplicated) transaction returns to the Dashboard (f-05 §1, step 6).
    await expect(page).toHaveURL(/^http:\/\/localhost:3000\/$/);
    await page.getByTestId('nav-reports').click();

    await setCategoryRange(page, bangkokDate(-30), today);
    await expect(rows.nth(1).getByTestId('category-amount')).toHaveText('600.00 ฿');
    await expect(page.getByTestId('category-total')).toHaveText('1,300.00 ฿');
    await expect
      .poll(async () => displayedSatang(await monthRows.nth(monthIndex).getByTestId('month-expense').innerText()))
      .toBe(expenseBefore + 10_000);
    expect(await page.evaluate(() => (window as unknown as { __noReload?: boolean }).__noReload)).toBe(true);
  });

  test('TEST-16.8 (AC-16.8): inline validation, empty range, error banner with Retry, and the zero-year note', async ({ page }) => {
    await insertSearchLedger(aliceId, bobId);
    await loginAs(page, 'alice@example.test');

    let failCategories = true;
    await page.route('**/api/v1/summary/categories?*', async (route) => {
      if (failCategories) {
        failCategories = false;
        await route.fulfill({
          status: 500,
          contentType: 'application/json',
          body: JSON.stringify({ error: { code: 'INTERNAL_ERROR', message: 'Something went wrong' } }),
        });
      } else {
        await route.continue();
      }
    });
    await page.goto('/reports');
    const categorySection = page.getByRole('region', { name: 'Spending by category' });
    await expect(categorySection.getByRole('alert')).toBeVisible();
    await categorySection.getByRole('button', { name: 'Retry' }).click();
    await expect(categorySection.getByRole('alert')).toHaveCount(0);

    // From later than To: inline error, no request.
    await setCategoryRange(page, bangkokDate(-2), bangkokDate(-10));
    await expect(page.getByTestId('reports-range-error')).toHaveText('The start date must be on or before the end date.');

    // A range with no spending.
    await setCategoryRange(page, bangkokDate(-30), bangkokDate(-11));
    await expect(page.getByTestId('category-empty')).toHaveText('No spending in this period.');
    await expect(page.getByTestId('category-row')).toHaveCount(0);

    // An invalid year, then a year with no activity.
    await page.getByTestId('reports-year').fill('1999');
    await expect(page.getByTestId('reports-year-error')).toHaveText('Enter a year from 2000 to 2100.');
    await page.getByTestId('reports-year').fill('2020');
    await expect(page.getByTestId('monthly-empty')).toHaveText('No income or expense recorded in 2020.');
    await expect(page.getByTestId('month-row')).toHaveCount(12);
    await page.getByTestId('reports-year-next').click();
    await expect(page.getByTestId('reports-year')).toHaveValue('2021');
    await expect(page.getByTestId('monthly-empty')).toHaveText('No income or expense recorded in 2021.');
  });

  test('TEST-16.8 (AC-16.8): at 360 px both tables stay readable and nothing overflows', async ({ page }) => {
    await insertSearchLedger(aliceId, bobId);
    await page.setViewportSize({ width: 360, height: 800 });
    await loginAs(page, 'alice@example.test');
    await page.goto('/reports');
    await setCategoryRange(page, bangkokDate(-30), bangkokDate(0));
    await expect(page.getByTestId('category-row')).toHaveCount(2);
    await expect(page.getByTestId('month-row')).toHaveCount(12);
    await expect(page.getByTestId('category-row').first().getByTestId('category-amount')).toBeVisible();
    await expectNoHorizontalOverflow(page);

    // Readable: no month name or amount in the monthly table is split across lines, and the table
    // fits its card without scrolling sideways.
    const monthly = await page.evaluate(() => {
      const table = document.querySelector('[data-testid="month-row"]')!.closest('table')!;
      const split = [...table.querySelectorAll('tbody th, tbody td')]
        .filter((cell) => {
          const range = document.createRange();
          range.selectNodeContents(cell);
          const lines = new Set([...range.getClientRects()].filter((rect) => rect.width > 0).map((rect) => Math.round(rect.top)));
          return lines.size > 1;
        })
        .map((cell) => cell.textContent);
      const box = table.parentElement!;
      return { split, sideways: box.scrollWidth - box.clientWidth };
    });
    expect(monthly.split).toEqual([]);
    expect(monthly.sideways).toBeLessThanOrEqual(0);
  });
});
