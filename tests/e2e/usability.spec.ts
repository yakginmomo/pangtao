import { test, expect, Page, Route } from '@playwright/test';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';
import { bangkokDate, insertSearchLedger } from '../helpers/ledger.helper';

/**
 * F-18 NFR-08 sweep (f-18 §2.2, TEST-18.2 to TEST-18.5): every screen at 360 × 740 shows its
 * loading state, an error banner whose Retry recovers, no horizontal overflow and a 401 redirect;
 * a user with no data sees each empty state; every form shows field-level messages before a
 * request and puts a server VALIDATION_ERROR on the field it names; a failed write keeps the input.
 */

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

// A User created the F-17 way: no accounts, no transactions.
const EMPTY_EMAIL = 'f18-empty@example.test';
const VIEWPORT = { width: 360, height: 740 };
const LOADING = '[role="status"][aria-label^="Loading"]';

const prisma = new PrismaClient();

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

async function removeEmptyUser(): Promise<void> {
  await prisma.user.deleteMany({ where: { email: EMPTY_EMAIL } });
}

async function login(page: Page, email: string): Promise<void> {
  await page.goto('/login');
  await page.fill('#email', email);
  await page.fill('#password', SEED_PASSWORD!);
  await page.click('button[type="submit"]');
  await expect(page).not.toHaveURL(/\/login/);
}

/** Client-side navigation (no reload), so the screen's queries run against the current session. */
async function spaNavigate(page: Page, path: string): Promise<void> {
  await page.evaluate((target) => {
    window.history.pushState({}, '', target);
    window.dispatchEvent(new PopStateEvent('popstate'));
  }, path);
}

async function expectNoHorizontalOverflow(page: Page, where: string): Promise<void> {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow, `${where} overflows horizontally at 360 px`).toBeLessThanOrEqual(0);
}

/**
 * A `position: fixed` dialog never adds to the page's scrollWidth, so the page check cannot see it
 * overflow: the dialog's own box must lie inside the viewport and its content must not scroll sideways.
 */
async function expectDialogFits(page: Page, testId: string): Promise<void> {
  const dialog = page.getByTestId(testId);
  await expect(dialog).toBeVisible();
  const box = await dialog.boundingBox();
  expect(box, `${testId} has no box`).not.toBeNull();
  expect(box!.x, `${testId} starts left of the viewport`).toBeGreaterThanOrEqual(0);
  expect(box!.x + box!.width, `${testId} ends right of the 360 px viewport`).toBeLessThanOrEqual(VIEWPORT.width);
  const sideways = await dialog.evaluate((element) => element.scrollWidth - element.clientWidth);
  expect(sideways, `${testId} content overflows sideways`).toBeLessThanOrEqual(0);
  await expectNoHorizontalOverflow(page, testId);
}

async function expectSettled(page: Page): Promise<void> {
  await expect(page.locator(LOADING)).toHaveCount(0);
  await expect(page.getByRole('alert')).toHaveCount(0);
}

/**
 * The first request to each distinct path matching `read` waits, so the loading state can be seen,
 * then answers 500; later requests reach the server.
 */
async function failFirstRead(page: Page, read: RegExp): Promise<void> {
  const failed = new Set<string>();
  await page.route(read, async (route: Route) => {
    const path = new URL(route.request().url()).pathname;
    if (route.request().method() !== 'GET' || failed.has(path)) {
      await route.continue();
      return;
    }
    failed.add(path);
    await new Promise((resolve) => setTimeout(resolve, 800));
    await route.fulfill({
      status: 500,
      contentType: 'application/json',
      body: JSON.stringify({ error: { code: 'INTERNAL_ERROR', message: 'An unexpected internal error occurred. Please contact support.' } }),
    });
  });
}

/** Answers the next matching request with a 400 VALIDATION_ERROR naming `field`. */
async function failNextWithValidation(page: Page, url: RegExp, field: string, issue: string, method?: string): Promise<void> {
  let used = false;
  await page.route(url, async (route: Route) => {
    if (used || (method && route.request().method() !== method)) {
      await route.continue();
      return;
    }
    used = true;
    await route.fulfill({
      status: 400,
      contentType: 'application/json',
      body: JSON.stringify({ error: { code: 'VALIDATION_ERROR', message: 'Request validation failed', details: [{ field, issue }] } }),
    });
  });
}

interface Screen {
  name: string;
  email: string;
  path: (ids: { payment: string }) => string;
  /** The screen's main read(s), failed once with a 500. */
  read: RegExp;
  /** A screen the 401 check starts from, whose reads differ from this one's. */
  from: string;
  /**
   * How the screen meets the expired session. Default: return to it from `from`, so its reads run
   * again. The Administrator has no other screen (the guard sends `/` back to Users), so Users
   * meets it through its own write.
   */
  expire?: (page: Page) => Promise<void>;
}

const DETAIL_READ = /\/api\/v1\/transactions\/[0-9a-f-]{36}$/;

const SCREENS: Screen[] = [
  { name: 'Dashboard', email: 'alice@example.test', path: () => '/', read: /\/api\/v1\/accounts$/, from: '/reports' },
  { name: 'Accounts', email: 'alice@example.test', path: () => '/accounts', read: /\/api\/v1\/accounts$/, from: '/reports' },
  { name: 'Transactions', email: 'alice@example.test', path: () => '/transactions', read: /\/api\/v1\/transactions\?/, from: '/reports' },
  { name: 'Transaction detail', email: 'alice@example.test', path: ({ payment }) => `/transactions/${payment}`, read: DETAIL_READ, from: '/reports' },
  { name: 'New transaction', email: 'alice@example.test', path: () => '/transactions/new', read: /\/api\/v1\/accounts$/, from: '/reports' },
  { name: 'Edit transaction', email: 'alice@example.test', path: ({ payment }) => `/transactions/${payment}/edit`, read: DETAIL_READ, from: '/reports' },
  {
    name: 'Duplicate',
    email: 'alice@example.test',
    path: ({ payment }) => `/transactions/new?duplicateOf=${payment}`,
    read: DETAIL_READ,
    from: '/reports',
  },
  { name: 'Favorites', email: 'alice@example.test', path: () => '/favorites', read: /\/api\/v1\/transactions\?.*favorite=true/, from: '/reports' },
  { name: 'Summary', email: 'alice@example.test', path: () => '/summary', read: /\/api\/v1\/summary\/income-expense/, from: '/reports' },
  { name: 'Reports', email: 'alice@example.test', path: () => '/reports', read: /\/api\/v1\/summary\/(categories|monthly)/, from: '/loans' },
  { name: 'Loans', email: 'alice@example.test', path: () => '/loans', read: /\/api\/v1\/loans/, from: '/reports' },
  // The Administrator's other screen is Not permitted, which reads nothing.
  {
    name: 'Users',
    email: 'admin@example.test',
    path: () => '/admin/users',
    read: /\/api\/v1\/admin\/users/,
    from: '/admin/users',
    expire: async (page) => {
      await page.getByTestId('toggle-bob@example.test').click();
      await page.getByTestId('confirm-status-change').click();
    },
  },
];

test.describe('F-18 NFR-08 usability sweep and failure handling (STS)', () => {
  let aliceId: string;
  let bobId: string;
  let payment: string;

  test.use({ viewport: VIEWPORT });

  test.beforeEach(async () => {
    ({ aliceId, bobId } = await resetLedgers());
    await prisma.session.deleteMany({ where: { user: { email: { in: ['alice@example.test', 'admin@example.test'] } } } });
    const ledger = await insertSearchLedger(aliceId, bobId);
    payment = ledger.cardChargeTransactionId;
  });

  test.afterAll(async () => {
    await resetLedgers();
    await removeEmptyUser();
    await prisma.$disconnect();
  });

  for (const screen of SCREENS) {
    test(`TEST-18.2, 18.4 (AC-18.2, AC-18.4, NFR-08): ${screen.name}: loading, error banner with Retry, 360 px and 401 → /login`, async ({
      page,
    }) => {
      await login(page, screen.email);
      const path = screen.path({ payment });

      // Loading, then the error banner; Retry recovers once the failure clears.
      await failFirstRead(page, screen.read);
      await page.goto(path);
      await expect(page.locator(LOADING).first()).toBeVisible();
      const retry = page.getByRole('alert').getByRole('button', { name: 'Retry' });
      await expect(retry.first()).toBeVisible();
      // Reports has one banner per section; each Retry clears its own.
      for (let remaining = await retry.count(); remaining > 0; remaining--) {
        await retry.first().click();
        await expect(retry).toHaveCount(remaining - 1);
      }
      await expectSettled(page);
      await expectNoHorizontalOverflow(page, screen.name);

      // An expired session: the screen's own read answers 401 and the app returns to /login.
      await spaNavigate(page, screen.from);
      await expect(page.locator(LOADING)).toHaveCount(0);
      await prisma.session.deleteMany({ where: { user: { email: screen.email } } });
      if (screen.expire) await screen.expire(page);
      else await spaNavigate(page, path);
      await expect(page).toHaveURL(/\/login$/);
    });
  }

  test('TEST-18.2 (AC-18.2): a user with no data sees the empty state with its next action on every screen that can be empty', async ({
    page,
  }) => {
    await removeEmptyUser();
    await prisma.user.create({
      data: {
        email: EMPTY_EMAIL,
        displayName: 'Empty Sweep',
        passwordHash: await bcrypt.hash(SEED_PASSWORD!, 4),
        role: 'USER',
        isActive: true,
      },
    });
    await login(page, EMPTY_EMAIL);

    await expect(page.getByTestId('dashboard-no-accounts')).toBeVisible();
    await expect(page.getByTestId('dashboard-no-accounts').getByRole('link', { name: 'Go to Accounts' })).toBeVisible();
    await expectNoHorizontalOverflow(page, 'Dashboard (empty)');

    await page.goto('/accounts');
    await expect(page.getByText('No accounts of this type.')).toHaveCount(5);
    await expect(page.getByTestId('new-account-button')).toBeVisible();
    await expectNoHorizontalOverflow(page, 'Accounts (empty)');

    await page.goto('/transactions');
    await expect(page.getByTestId('history-empty')).toBeVisible();
    await expectNoHorizontalOverflow(page, 'Transactions (empty)');

    await page.goto('/transactions/new');
    await expect(page.getByTestId('transaction-form-empty')).toBeVisible();
    await expectNoHorizontalOverflow(page, 'New transaction (empty)');

    await page.goto('/favorites');
    await expect(page.getByTestId('favorites-empty')).toBeVisible();
    await expectNoHorizontalOverflow(page, 'Favorites (empty)');

    // F-08 §2.2: the Summary's empty state is the zero state.
    await page.goto('/summary');
    await expect(page.getByTestId('summary-income')).toHaveText('0.00 ฿');
    await expect(page.getByTestId('summary-expense')).toHaveText('0.00 ฿');
    await expectNoHorizontalOverflow(page, 'Summary (empty)');

    await page.goto('/reports');
    await expect(page.getByTestId('category-empty')).toBeVisible();
    await expect(page.getByTestId('monthly-empty')).toBeVisible();
    await expectNoHorizontalOverflow(page, 'Reports (empty)');

    await page.goto('/loans');
    await expect(page.getByTestId('loans-empty')).toBeVisible();
    await expect(page.getByTestId('loans-empty-accounts-link')).toBeVisible();
    await expectNoHorizontalOverflow(page, 'Loans (empty)');
  });

  test('TEST-18.2 (AC-18.2): Transaction detail for an id that does not exist shows the not-found message', async ({ page }) => {
    await login(page, 'alice@example.test');
    await page.goto('/transactions/00000000-0000-4000-8000-000000000000');
    await expect(page.getByTestId('transaction-not-found')).toHaveText('Transaction not found.');
    await expect(page.getByRole('alert')).toHaveCount(0);
    await expectNoHorizontalOverflow(page, 'Transaction detail (not found)');
  });

  test('TEST-18.4 (AC-18.4): Login and Not permitted, and every dialog, fit 360 px', async ({ page }) => {
    await page.goto('/login');
    await expect(page.locator('#email')).toBeVisible();
    await expectNoHorizontalOverflow(page, 'Login');

    await login(page, 'alice@example.test');
    await page.getByTestId('set-opening-balance-Wallet').click();
    await expectDialogFits(page, 'opening-balance-dialog');
    await page.keyboard.press('Escape');
    await page.getByTestId('remove-opening-balance-Bank Account').click();
    await expectDialogFits(page, 'remove-opening-dialog');
    await page.keyboard.press('Escape');

    await page.goto('/accounts');
    await page.getByTestId('archive-Wallet').click();
    await expect(page.getByTestId('archive-confirm')).toBeVisible();
    await expectNoHorizontalOverflow(page, 'Archive dialog');
    await page.getByTestId('archive-cancel').click();
    await page.getByTestId('new-account-button').click();
    await expect(page.getByTestId('new-account-form')).toBeVisible();
    await expectNoHorizontalOverflow(page, 'New account form');

    await page.goto(`/transactions/${payment}`);
    await page.getByTestId('transaction-void').click();
    await expectDialogFits(page, 'void-dialog');
    await page.getByTestId('void-cancel').click();

    await page.goto('/transactions');
    await page.getByTestId('filters-toggle').click();
    await expect(page.getByTestId('history-filters')).toBeVisible();
    await expectNoHorizontalOverflow(page, 'Transactions with filters');

    await prisma.session.deleteMany({ where: { user: { email: 'alice@example.test' } } });
    await login(page, 'admin@example.test');
    await page.getByTestId('create-user-open').click();
    await expectDialogFits(page, 'create-user-dialog');
    await page.keyboard.press('Escape');
    await page.getByTestId('toggle-bob@example.test').click();
    await expectDialogFits(page, 'confirm-modal');
    await page.keyboard.press('Escape');

    // Not permitted is what a User sees on the Administrator's screen.
    await prisma.session.deleteMany({ where: { user: { email: 'admin@example.test' } } });
    await login(page, 'alice@example.test');
    await page.goto('/admin/users');
    await expect(page.getByRole('heading', { name: /not permitted/i })).toBeVisible();
    await expectNoHorizontalOverflow(page, 'Not permitted');
  });

  test('TEST-18.3 (AC-18.3): Login, transaction, account, filter and Create user forms: a field message before any request, and a server error on the named field', async ({
    page,
  }) => {
    // Login.
    await page.goto('/login');
    await page.fill('#email', 'not-an-email');
    await page.click('button[type="submit"]');
    await expect(page.locator('#email-error')).toBeVisible();
    await failNextWithValidation(page, /\/api\/v1\/auth\/login$/, 'password', 'password must be at most 128 characters');
    await page.fill('#email', 'alice@example.test');
    await page.fill('#password', SEED_PASSWORD!);
    await page.click('button[type="submit"]');
    await expect(page.locator('#password-error')).toHaveText('password must be at most 128 characters');
    await page.unrouteAll({ behavior: 'wait' });
    await login(page, 'alice@example.test');

    // Transaction form.
    await page.goto('/transactions/new');
    await page.getByTestId('payment-total').fill('12.345');
    await expect(page.getByTestId('payment-total-error')).toBeVisible();
    await page.getByTestId('payment-source').selectOption({ label: 'Bank Account' });
    await page.getByTestId('payment-total').fill('100.00');
    await page.getByTestId('line-target-0').selectOption({ label: 'Groceries' });
    await page.getByTestId('line-amount-0').fill('0');
    await expect(page.getByTestId('line-amount-0-error')).toBeVisible();
    await page.getByTestId('line-amount-0').fill('100.00');
    let transactionPosts = 0;
    const countPosts = (request: { method(): string; url(): string }) => {
      if (request.method() === 'POST' && /\/api\/v1\/transactions$/.test(request.url())) transactionPosts++;
    };
    page.on('request', countPosts);
    await page.getByTestId('payment-date').fill(bangkokDate(1));
    await page.getByTestId('payment-submit').click();
    await expect(page.getByTestId('payment-date-error')).toHaveText('Date cannot be later than today.');
    expect(transactionPosts).toBe(0);
    page.off('request', countPosts);
    await page.getByTestId('payment-date').fill(bangkokDate(0));
    await failNextWithValidation(page, /\/api\/v1\/transactions$/, 'txnDate', 'txnDate cannot be in the future', 'POST');
    await page.getByTestId('payment-submit').click();
    await expect(page.getByTestId('payment-date-error')).toHaveText('txnDate cannot be in the future');

    // Account form.
    await page.goto('/accounts');
    await page.getByTestId('new-account-button').click();
    await page.getByTestId('new-account-name').fill('   ');
    await page.getByTestId('new-account-name').blur();
    await expect(page.getByTestId('new-account-name-error')).toBeVisible();

    // Filters (behind the Filters toggle at 360 px).
    await page.goto('/transactions');
    await page.getByTestId('filters-toggle').click();
    await page.locator('#filter-from').fill(bangkokDate(0));
    await page.locator('#filter-to').fill(bangkokDate(-5));
    await expect(page.getByTestId('filter-from-error')).toBeVisible();
    await page.locator('#filter-to').fill(bangkokDate(0));
    await failNextWithValidation(page, /\/api\/v1\/transactions\?.*q=lunch/, 'q', 'q must be at most 100 characters');
    await page.getByLabel('Text', { exact: true }).fill('lunch');
    await page.getByTestId('filters-apply').click();
    await expect(page.getByTestId('filter-q-error')).toHaveText('q must be at most 100 characters');

    // Create user (Administrator).
    await prisma.session.deleteMany({ where: { user: { email: 'alice@example.test' } } });
    await login(page, 'admin@example.test');
    await page.getByTestId('create-user-open').click();
    await page.locator('#create-user-email').fill('not-an-email');
    await expect(page.getByTestId('create-user-email-error')).toBeVisible();
    await page.locator('#create-user-email').fill('f18-carol@example.test');
    await page.locator('#create-user-name').fill('Carol');
    await page.locator('#create-user-password').fill('sweep-test-value-1');
    await failNextWithValidation(page, /\/api\/v1\/admin\/users$/, 'displayName', 'Display name must be at most 100 characters', 'POST');
    await page.getByTestId('create-user-submit').click();
    await expect(page.getByTestId('create-user-name-error')).toHaveText('Display name must be at most 100 characters');
  });

  test('TEST-18.3 (AC-18.3): opening-balance date, Reports range and year, and Create user name and password show a message before any request', async ({
    page,
  }) => {
    const writes: string[] = [];
    page.on('request', (request) => {
      if (request.method() !== 'GET') writes.push(`${request.method()} ${new URL(request.url()).pathname}`);
    });
    await login(page, 'alice@example.test');
    writes.length = 0;

    await page.getByTestId('set-opening-balance-Wallet').click();
    await page.getByTestId('opening-amount').fill('100.00');
    await page.getByTestId('opening-date').fill(bangkokDate(1));
    await page.getByTestId('opening-balance-save').click();
    await expect(page.getByTestId('opening-balance-error')).toHaveText('Date cannot be later than today.');
    await expect(page.getByTestId('opening-date')).toHaveAttribute('aria-invalid', 'true');
    await page.keyboard.press('Escape');

    await page.goto('/reports');
    await page.getByTestId('reports-from').fill(bangkokDate(0));
    await page.getByTestId('reports-to').fill(bangkokDate(-3));
    await expect(page.getByTestId('reports-range-error')).toHaveText('The start date must be on or before the end date.');
    await page.getByTestId('reports-year').fill('2101');
    await expect(page.getByTestId('reports-year-error')).toHaveText('Enter a year from 2000 to 2100.');
    await expect(page.getByTestId('reports-year')).toHaveAttribute('aria-invalid', 'true');
    expect(writes).toEqual([]);

    await prisma.session.deleteMany({ where: { user: { email: 'alice@example.test' } } });
    await login(page, 'admin@example.test');
    writes.length = 0;
    await page.getByTestId('create-user-open').click();
    await page.locator('#create-user-email').fill('f18-dana@example.test');
    await page.locator('#create-user-name').fill('   ');
    await expect(page.getByTestId('create-user-name-error')).toHaveText('Display name is required');
    await page.locator('#create-user-name').fill('Dana');
    await page.locator('#create-user-password').fill('too-short');
    await expect(page.getByTestId('create-user-password-error')).toHaveText('Password must be 12 to 128 characters');
    await page.locator('#create-user-password').fill('F18-DANA@example.test');
    await expect(page.getByTestId('create-user-password-error')).toHaveText('Password must not be the email');
    await expect(page.getByTestId('create-user-submit')).toBeDisabled();
    expect(writes).toEqual([]);
  });

  test('TEST-18.3 (AC-18.3), S3-02: New account and rename: a server validation error shows its issue on the field it names', async ({
    page,
  }) => {
    await login(page, 'alice@example.test');
    await page.goto('/accounts');
    await page.getByTestId('new-account-button').click();
    await page.getByTestId('new-account-name').fill('Savings');
    await failNextWithValidation(page, /\/api\/v1\/accounts$/, 'name', 'name must be at most 50 characters', 'POST');
    await page.getByTestId('new-account-submit').click();
    await expect(page.getByTestId('new-account-name-error')).toHaveText('name must be at most 50 characters');

    await page.getByTestId('new-account-type').selectOption('CASH');
    await failNextWithValidation(page, /\/api\/v1\/accounts$/, 'subtype', 'subtype must be WALLET or BANK for a Cash account', 'POST');
    await page.getByTestId('new-account-submit').click();
    await expect(page.getByTestId('new-account-subtype-error')).toHaveText('subtype must be WALLET or BANK for a Cash account');
    await expect(page.getByTestId('new-account-subtype')).toHaveAttribute('aria-invalid', 'true');
    await expect(page.getByTestId('new-account-name')).toHaveAttribute('aria-invalid', 'false');
    await page.getByTestId('new-account-cancel').click();

    await page.getByTestId('rename-Wallet').click();
    await page.getByTestId('rename-input').fill('Pocket');
    await failNextWithValidation(page, /\/api\/v1\/accounts\/[0-9a-f-]{36}$/, 'name', 'name must be at most 50 characters', 'PATCH');
    await page.getByTestId('rename-save').click();
    await expect(page.getByTestId('rename-error')).toHaveText('name must be at most 50 characters');
  });

  test('TEST-18.3 (AC-18.3), S3-01: opening balance dialog: a server validation error is shown on the field it names', async ({ page }) => {
    await login(page, 'alice@example.test');
    await page.getByTestId('set-opening-balance-Wallet').click();
    await page.getByTestId('opening-amount').fill('12.345');
    await page.getByTestId('opening-balance-save').click();
    await expect(page.getByTestId('opening-balance-error')).toHaveText('Enter a valid amount in THB with at most 2 decimal places.');
    await expect(page.getByTestId('opening-amount')).toHaveAttribute('aria-invalid', 'true');

    await page.getByTestId('opening-amount').fill('100.00');
    await failNextWithValidation(page, /\/opening-balance$/, 'date', 'date must not be later than today', 'POST');
    await page.getByTestId('opening-balance-save').click();
    await expect(page.getByTestId('opening-balance-error')).toHaveText('date must not be later than today');
    await expect(page.getByTestId('opening-date')).toHaveAttribute('aria-invalid', 'true');
    await expect(page.getByTestId('opening-amount')).toHaveAttribute('aria-invalid', 'false');
    await expect(page.getByTestId('opening-balance-dialog').locator('.pt-error-banner')).toHaveCount(0);
  });

  test('TEST-18.3 (AC-18.3), S3-03: Summary range: a server validation error is shown on the range fields', async ({ page }) => {
    await login(page, 'alice@example.test');
    await page.goto('/summary');
    await page.getByTestId('summary-preset-custom').click();
    await page.getByTestId('summary-range-from').fill(bangkokDate(0));
    await page.getByTestId('summary-range-to').fill(bangkokDate(-5));
    await expect(page.getByTestId('summary-range-error')).toBeVisible();

    await failNextWithValidation(page, /\/api\/v1\/summary\/income-expense/, 'from', 'from must be a valid calendar date in YYYY-MM-DD format');
    await page.getByTestId('summary-range-to').fill(bangkokDate(0));
    await expect(page.getByTestId('summary-range-error')).toHaveText('from must be a valid calendar date in YYYY-MM-DD format');
    await expect(page.getByTestId('summary-range-from')).toHaveAttribute('aria-invalid', 'true');
    await expect(page.locator('.pt-error-banner')).toHaveCount(0);
  });

  test('TEST-18.3 (AC-18.3), S3-04: Reports range and year: a server validation error is shown on the named field', async ({ page }) => {
    await login(page, 'alice@example.test');
    await failNextWithValidation(page, /\/api\/v1\/summary\/categories/, 'to', 'to must be a valid calendar date in YYYY-MM-DD format');
    await failNextWithValidation(page, /\/api\/v1\/summary\/monthly/, 'year', 'year must be from 2000 to 2100');
    await page.goto('/reports');
    await expect(page.getByTestId('reports-range-error')).toHaveText('to must be a valid calendar date in YYYY-MM-DD format');
    await expect(page.getByTestId('reports-to')).toHaveAttribute('aria-invalid', 'true');
    await expect(page.getByTestId('reports-year-error')).toHaveText('year must be from 2000 to 2100');
    await expect(page.getByTestId('reports-year')).toHaveAttribute('aria-invalid', 'true');
    await expect(page.locator('.pt-error-banner')).toHaveCount(0);
  });

  test('TEST-18.5 (AC-18.5): a Payment whose save answers 500 keeps every field, and the retry saves it once', async ({ page }) => {
    await login(page, 'alice@example.test');
    const before = await prisma.transaction.count({ where: { userId: aliceId } });
    await page.goto('/transactions/new');
    await page.getByTestId('payment-source').selectOption({ label: 'Bank Account' });
    await page.getByTestId('payment-date').fill(bangkokDate(-1));
    await page.getByTestId('payment-total').fill('250.00');
    await page.getByTestId('payment-memo').fill('F-18 retry');
    await page.getByTestId('line-target-0').selectOption({ label: 'Groceries' });
    await page.getByTestId('line-amount-0').fill('250.00');
    await page.getByTestId('line-note-0').fill('market');

    let failed = false;
    await page.route(/\/api\/v1\/transactions$/, async (route) => {
      if (!failed && route.request().method() === 'POST') {
        failed = true;
        await route.fulfill({
          status: 500,
          contentType: 'application/json',
          body: JSON.stringify({ error: { code: 'INTERNAL_ERROR', message: 'An unexpected internal error occurred. Please contact support.' } }),
        });
        return;
      }
      await route.continue();
    });
    await page.getByTestId('payment-submit').click();
    await expect(page.locator('.pt-error-banner')).toBeVisible();
    await expect(page.getByTestId('payment-source').locator('option:checked')).toHaveText(/Bank Account/);
    await expect(page.getByTestId('payment-date')).toHaveValue(bangkokDate(-1));
    await expect(page.getByTestId('payment-total')).toHaveValue('250.00');
    await expect(page.getByTestId('payment-memo')).toHaveValue('F-18 retry');
    await expect(page.getByTestId('line-target-0').locator('option:checked')).toHaveText(/Groceries/);
    await expect(page.getByTestId('line-amount-0')).toHaveValue('250.00');
    await expect(page.getByTestId('line-note-0')).toHaveValue('market');
    expect(await prisma.transaction.count({ where: { userId: aliceId } })).toBe(before);

    await page.getByTestId('payment-submit').click();
    await expect(page).toHaveURL(/^http:\/\/localhost:3000\/$/);
    expect(await prisma.transaction.count({ where: { userId: aliceId } })).toBe(before + 1);
    expect(await prisma.transaction.count({ where: { userId: aliceId, memo: 'F-18 retry' } })).toBe(1);
  });

  test('TEST-18.5 (AC-18.5): Login whose request answers 500 shows the error banner, keeps the input, and logging in again works', async ({
    page,
  }) => {
    let failed = false;
    await page.route(/\/api\/v1\/auth\/login$/, async (route) => {
      if (!failed) {
        failed = true;
        await route.fulfill({
          status: 500,
          contentType: 'application/json',
          body: JSON.stringify({ error: { code: 'INTERNAL_ERROR', message: 'An unexpected internal error occurred. Please contact support.' } }),
        });
        return;
      }
      await route.continue();
    });
    await page.goto('/login');
    await page.fill('#email', 'alice@example.test');
    await page.fill('#password', SEED_PASSWORD!);
    await page.click('button[type="submit"]');
    await expect(page.getByRole('alert')).toContainText('An unexpected internal error occurred');
    await expect(page.locator('#email')).toHaveValue('alice@example.test');
    await expect(page.locator('#password')).toHaveValue(SEED_PASSWORD!);
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL(/^http:\/\/localhost:3000\/$/);
  });

  test('TEST-18.5 (AC-18.5): a read whose request is aborted shows the error banner, and Retry recovers', async ({ page }) => {
    await login(page, 'alice@example.test');
    let aborted = false;
    await page.route(/\/api\/v1\/transactions\?/, async (route) => {
      if (!aborted) {
        aborted = true;
        await route.abort('failed');
        return;
      }
      await route.continue();
    });
    await page.goto('/transactions');
    const banner = page.getByRole('alert');
    await expect(banner.getByRole('button', { name: 'Retry' })).toBeVisible();
    await banner.getByRole('button', { name: 'Retry' }).click();
    await expect(page.getByTestId('history-row')).toHaveCount(6);
    await expect(page.getByRole('alert')).toHaveCount(0);
  });

  test('TEST-18.5 (AC-18.5): a Payment whose save is aborted keeps every field, saves nothing, and the retry saves it once', async ({
    page,
  }) => {
    await login(page, 'alice@example.test');
    const before = await prisma.transaction.count({ where: { userId: aliceId } });
    await page.goto('/transactions/new');
    await page.getByTestId('payment-source').selectOption({ label: 'Bank Account' });
    await page.getByTestId('payment-total').fill('75.00');
    await page.getByTestId('payment-memo').fill('F-18 aborted');
    await page.getByTestId('line-target-0').selectOption({ label: 'Dining' });
    await page.getByTestId('line-amount-0').fill('75.00');

    let aborted = false;
    await page.route(/\/api\/v1\/transactions$/, async (route) => {
      if (!aborted && route.request().method() === 'POST') {
        aborted = true;
        await route.abort('failed');
        return;
      }
      await route.continue();
    });
    await page.getByTestId('payment-submit').click();
    await expect(page.locator('.pt-error-banner')).toBeVisible();
    await expect(page.getByTestId('payment-total')).toHaveValue('75.00');
    await expect(page.getByTestId('payment-memo')).toHaveValue('F-18 aborted');
    await expect(page.getByTestId('line-target-0').locator('option:checked')).toHaveText(/Dining/);
    await expect(page.getByTestId('line-amount-0')).toHaveValue('75.00');
    expect(await prisma.transaction.count({ where: { userId: aliceId } })).toBe(before);

    await page.getByTestId('payment-submit').click();
    await expect(page).toHaveURL(/^http:\/\/localhost:3000\/$/);
    expect(await prisma.transaction.count({ where: { userId: aliceId, memo: 'F-18 aborted' } })).toBe(1);
  });

  test('TEST-18.5 (AC-18.5): an Edit whose save answers 500 keeps the change, alters nothing, and the retry saves it once', async ({
    page,
  }) => {
    await login(page, 'alice@example.test');
    const original = await prisma.transaction.findUniqueOrThrow({ where: { id: payment }, select: { memo: true, updatedAt: true } });
    await page.goto(`/transactions/${payment}/edit`);
    await page.getByTestId('payment-memo').fill('F-18 edited');

    let failed = false;
    await page.route(/\/api\/v1\/transactions\/[0-9a-f-]{36}$/, async (route) => {
      if (!failed && route.request().method() === 'PATCH') {
        failed = true;
        await route.fulfill({
          status: 500,
          contentType: 'application/json',
          body: JSON.stringify({ error: { code: 'INTERNAL_ERROR', message: 'An unexpected internal error occurred. Please contact support.' } }),
        });
        return;
      }
      await route.continue();
    });
    await page.getByTestId('payment-submit').click();
    await expect(page.locator('.pt-error-banner')).toBeVisible();
    await expect(page.getByTestId('payment-memo')).toHaveValue('F-18 edited');
    expect(await prisma.transaction.findUniqueOrThrow({ where: { id: payment }, select: { memo: true, updatedAt: true } })).toEqual(original);

    await page.getByTestId('payment-submit').click();
    await expect(page).toHaveURL(new RegExp(`/transactions/${payment}$`));
    expect((await prisma.transaction.findUniqueOrThrow({ where: { id: payment }, select: { memo: true } })).memo).toBe('F-18 edited');
  });

  test('TEST-18.5 (AC-18.5): a double click on Save sends one request and saves one Payment', async ({ page }) => {
    await login(page, 'alice@example.test');
    const before = await prisma.transaction.count({ where: { userId: aliceId } });
    await page.goto('/transactions/new');
    await page.getByTestId('payment-source').selectOption({ label: 'Bank Account' });
    await page.getByTestId('payment-total').fill('40.00');
    await page.getByTestId('payment-memo').fill('F-18 double click');
    await page.getByTestId('line-target-0').selectOption({ label: 'Dining' });
    await page.getByTestId('line-amount-0').fill('40.00');

    let posts = 0;
    page.on('request', (request) => {
      if (request.method() === 'POST' && /\/api\/v1\/transactions$/.test(request.url())) posts++;
    });
    await page.getByTestId('payment-submit').dblclick();
    await expect(page).toHaveURL(/^http:\/\/localhost:3000\/$/);
    expect(posts).toBe(1);
    expect(await prisma.transaction.count({ where: { userId: aliceId } })).toBe(before + 1);
  });

  test('TEST-18.5 (AC-18.5): a session that expires while the form is open redirects to /login on submit and saves nothing', async ({ page }) => {
    await login(page, 'alice@example.test');
    const before = await prisma.transaction.count({ where: { userId: aliceId } });
    await page.goto('/transactions/new');
    await page.getByTestId('payment-source').selectOption({ label: 'Bank Account' });
    await page.getByTestId('payment-total').fill('60.00');
    await page.getByTestId('line-target-0').selectOption({ label: 'Telecom' });
    await page.getByTestId('line-amount-0').fill('60.00');

    await prisma.session.deleteMany({ where: { userId: aliceId } });
    await page.getByTestId('payment-submit').click();
    await expect(page).toHaveURL(/\/login$/);
    expect(await prisma.transaction.count({ where: { userId: aliceId } })).toBe(before);
  });
});
