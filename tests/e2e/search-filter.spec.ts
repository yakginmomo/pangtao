import { test, expect, Page } from '@playwright/test';
import { PrismaClient } from '@prisma/client';
import { insertSearchLedger } from '../helpers/ledger.helper';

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

/** The transaction id each visible history row links to, top to bottom. */
async function rowIds(page: Page): Promise<string[]> {
  const hrefs = await page.getByTestId('history-open').evaluateAll((links) => links.map((link) => link.getAttribute('href') ?? ''));
  return hrefs.map((href) => href.replace('/transactions/', ''));
}

test.describe('F-14 Search and Filter History (STS)', () => {
  let aliceId: string;
  let bobId: string;

  test.beforeEach(async () => {
    ({ aliceId, bobId } = await resetLedgers());
  });

  test.afterAll(async () => {
    await resetLedgers();
    await prisma.$disconnect();
  });

  test('TEST-14.9 (AC-14.9): filter by category, text and amount with chips and URL state; inline errors; empty result; clear', async ({
    page,
  }) => {
    const ledger = await insertSearchLedger(aliceId, bobId);
    await loginAs(page, 'alice@example.test');
    await page.goto('/transactions');
    await expect(page.getByTestId('history-row')).toHaveCount(6);

    // Category Dining: (6) voided and (3).
    await page.getByLabel('Category', { exact: true }).selectOption({ label: 'Dining' });
    await page.getByTestId('filters-apply').click();
    await expect(page).toHaveURL(new RegExp(`categoryId=${ledger.ids['Dining']}`));
    await expect(page.getByTestId('history-row')).toHaveCount(2);
    expect(await rowIds(page)).toEqual([ledger.voidedTransactionId, ledger.cardChargeTransactionId]);
    await expect(page.getByTestId('history-row').first().getByTestId('history-voided')).toBeVisible();
    await expect(page.getByTestId('filter-chip')).toHaveText(['Category: Dining']);
    await expect(page.getByTestId('history-match-count')).toHaveText('2 transactions match');

    // Add Text "lunch": (3) only, and a reload keeps the URL and the list.
    await page.getByLabel('Text', { exact: true }).fill('lunch');
    await page.getByTestId('filters-apply').click();
    await expect(page).toHaveURL(/q=lunch/);
    await expect(page.getByTestId('history-row')).toHaveCount(1);
    const filteredUrl = page.url();
    await page.reload();
    expect(page.url()).toBe(filteredUrl);
    await expect(page.getByTestId('history-row')).toHaveCount(1);
    expect(await rowIds(page)).toEqual([ledger.cardChargeTransactionId]);
    await expect(page.getByTestId('filter-chip')).toHaveText(['Category: Dining', 'Text: "lunch"']);
    await expect(page.getByLabel('Text', { exact: true })).toHaveValue('lunch');

    // Minimum above maximum: inline error, Apply disabled, no request sent.
    const historyRequests: string[] = [];
    page.on('request', (req) => {
      if (req.url().includes('/api/v1/transactions')) historyRequests.push(req.url());
    });
    await page.getByLabel('Minimum amount (THB)', { exact: true }).fill('2,000.00');
    await page.getByLabel('Maximum amount (THB)', { exact: true }).fill('1,000.00');
    await expect(page.getByTestId('filter-min-error')).toHaveText('Minimum must not be above maximum.');
    await expect(page.getByTestId('filters-apply')).toBeDisabled();
    expect(historyRequests).toEqual([]);

    // Fix it, clear Category and Text: amount 1,000.00–2,000.00 is (3) only.
    await page.getByLabel('Minimum amount (THB)', { exact: true }).fill('1,000.00');
    await page.getByLabel('Maximum amount (THB)', { exact: true }).fill('2,000.00');
    await expect(page.getByTestId('filter-min-error')).toHaveCount(0);
    await page.getByLabel('Category', { exact: true }).selectOption({ label: 'Any category' });
    await page.getByLabel('Text', { exact: true }).fill('');
    await page.getByTestId('filters-apply').click();
    await expect(page).toHaveURL(/minAmount=100000&maxAmount=200000$/);
    await expect(page.getByTestId('history-row')).toHaveCount(1);
    expect(await rowIds(page)).toEqual([ledger.cardChargeTransactionId]);
    await expect(page.getByTestId('filter-chip')).toHaveText(['Amount: 1,000.00–2,000.00 ฿']);

    // A chip removes its own filter.
    await page.getByRole('button', { name: 'Remove filter Amount: 1,000.00–2,000.00 ฿' }).click();
    await expect(page.getByTestId('history-row')).toHaveCount(6);
    await expect(page.getByTestId('filter-chip')).toHaveCount(0);

    // No match: the empty-result message with Clear filters.
    await page.getByLabel('Text', { exact: true }).fill('zzz');
    await page.getByTestId('filters-apply').click();
    const empty = page.getByTestId('history-filtered-empty');
    await expect(empty).toContainText('No transactions match these filters.');
    await expect(page.getByTestId('history-row')).toHaveCount(0);

    // Clear filters: all six rows and a clean URL.
    await empty.getByRole('button', { name: 'Clear filters' }).click();
    await expect(page).toHaveURL(/\/transactions$/);
    await expect(page.getByTestId('history-row')).toHaveCount(6);
    await expect(page.getByLabel('Text', { exact: true })).toHaveValue('');
  });

  test('TEST-14.9 (AC-14.9): at 360 px the filter panel opens from Filters, shows the active count, and nothing overflows', async ({
    page,
  }) => {
    const ledger = await insertSearchLedger(aliceId, bobId);
    await page.setViewportSize({ width: 360, height: 800 });
    await loginAs(page, 'alice@example.test');
    await page.goto(`/transactions?categoryId=${ledger.ids['Dining']}&q=lunch`);

    await expect(page.getByTestId('history-row')).toHaveCount(1);
    const toggle = page.getByTestId('filters-toggle');
    await expect(toggle).toHaveText(/Filters \(2\)/);
    await expect(page.getByTestId('history-filters')).toBeHidden();
    await expectNoHorizontalOverflow(page);

    await toggle.click();
    await expect(page.getByTestId('history-filters')).toBeVisible();
    await expect(page.getByLabel('Text', { exact: true })).toHaveValue('lunch');
    await expectNoHorizontalOverflow(page);

    await page.getByTestId('filters-clear').click();
    await expect(page.getByTestId('history-row')).toHaveCount(6);
    await expect(toggle).toHaveText(/^Filters$/);
    await expectNoHorizontalOverflow(page);
  });

  test('TEST-14.9 (AC-14.9): a stale link to an unknown account shows "That account was not found" and clears that filter', async ({
    page,
  }) => {
    await insertSearchLedger(aliceId, bobId);
    const bobDining = (await prisma.account.findFirstOrThrow({ where: { userId: bobId, name: 'Dining' } })).id;
    await loginAs(page, 'alice@example.test');
    await page.goto(`/transactions?categoryId=${bobDining}`);

    await expect(page.getByTestId('history-notice')).toHaveText('That account was not found');
    await expect(page).toHaveURL(/\/transactions$/);
    await expect(page.getByTestId('history-row')).toHaveCount(6);
  });

  test('TEST-14.9 (AC-14.9): a 404 clears only the stale filter account, and the notice does not return on reload (PR #86 review)', async ({
    page,
  }) => {
    const ledger = await insertSearchLedger(aliceId, bobId);
    const bobDining = (await prisma.account.findFirstOrThrow({ where: { userId: bobId, name: 'Dining' } })).id;
    const bank = ledger.ids['Bank Account'];
    await loginAs(page, 'alice@example.test');
    await page.goto(`/transactions?accountId=${bank}&categoryId=${bobDining}`);

    // f-14 §2.2: "clears that filter": the valid Bank Account filter stays.
    await expect(page.getByTestId('history-notice')).toHaveText('That account was not found');
    await expect(page).toHaveURL(new RegExp(`/transactions\\?accountId=${bank}$`));
    await expect(page.getByTestId('history-row')).toHaveCount(4);
    await expect(page.getByTestId('filter-chip')).toHaveText(['Account: Bank Account']);

    await page.reload();
    await expect(page.getByTestId('history-row')).toHaveCount(4);
    await expect(page.getByTestId('history-notice')).toHaveCount(0);
  });

  test('TEST-14.9 (AC-14.9): an oversized amount in the URL shows an inline error instead of a blank page (PR #86 review)', async ({
    page,
  }) => {
    await insertSearchLedger(aliceId, bobId);
    await loginAs(page, 'alice@example.test');
    await page.goto('/transactions?minAmount=99999999999999999999');

    await expect(page.getByRole('heading', { name: 'Transaction history' })).toBeVisible();
    await expect(page.getByTestId('filter-chip')).toHaveText(['Amount: from 999,999,999,999,999,999.99 ฿']);
    await expect(page.getByTestId('filter-min-error')).toHaveText('Amount must be at most 100,000,000.00 THB.');
    await expect(page.getByTestId('filters-apply')).toBeDisabled();
  });

  test('TEST-14.9 (AC-14.9): when the accounts cannot be loaded the filter panel says so with Retry (PR #86 review)', async ({
    page,
  }) => {
    await insertSearchLedger(aliceId, bobId);
    await loginAs(page, 'alice@example.test');
    let failAccounts = true;
    await page.route('**/api/v1/accounts', async (route) => {
      if (failAccounts) {
        await route.fulfill({
          status: 500,
          contentType: 'application/json',
          body: JSON.stringify({ error: { code: 'INTERNAL_ERROR', message: 'Something went wrong' } }),
        });
      } else {
        await route.continue();
      }
    });
    await page.goto('/transactions');

    const banner = page.getByTestId('filter-accounts-error');
    await expect(banner).toContainText('Unable to load your accounts for the filters.');
    await expect(page.getByTestId('history-row')).toHaveCount(6);

    failAccounts = false;
    await banner.getByRole('button', { name: 'Retry' }).click();
    await expect(banner).toHaveCount(0);
    await expect(page.getByLabel('Category', { exact: true }).locator('option', { hasText: 'Dining' })).toHaveCount(1);
  });
});
