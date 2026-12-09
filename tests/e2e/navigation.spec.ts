import { test, expect, Page } from '@playwright/test';

/**
 * App navigation (System-Level SDS §3, NFR-08): on desktop the role's links, the user and Log out
 * share the top bar; below 1100 px a Menu button opens them in a panel that closes when a link is
 * followed, on Escape and on a click outside the bar.
 */

const SEED_PASSWORD = process.env.SEED_DEFAULT_PASSWORD;
if (!SEED_PASSWORD) {
  throw new Error('SEED_DEFAULT_PASSWORD must be set in .env to run the E2E suite.');
}

const USER_LINKS = ['Dashboard', 'Accounts', 'History', 'Favorites', 'Summary', 'Reports', 'Loans'];

async function loginAs(page: Page, email: string, landing: RegExp): Promise<void> {
  await page.goto('/login');
  await page.fill('#email', email);
  await page.fill('#password', SEED_PASSWORD!);
  await page.click('button[type="submit"]');
  await expect(page).toHaveURL(landing);
}

async function expectNoHorizontalOverflow(page: Page): Promise<void> {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
}

const mainNav = (page: Page) => page.getByRole('navigation', { name: 'Main' });
const menuButton = (page: Page) => page.getByRole('button', { name: 'Menu' });

test.describe('App navigation (NFR-08)', () => {
  test('on desktop the User sees every link, the current page marked, and no Menu button', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await loginAs(page, 'alice@example.test', /\/$/);

    await expect(menuButton(page)).toBeHidden();
    for (const name of USER_LINKS) {
      await expect(mainNav(page).getByRole('link', { name, exact: true })).toBeVisible();
    }
    await expect(mainNav(page).getByRole('link', { name: 'Dashboard' })).toHaveAttribute('aria-current', 'page');
    await expect(page.getByRole('banner').getByRole('button', { name: 'Log out' })).toBeVisible();

    // The whole bar is one row.
    const header = await page.getByRole('banner').boundingBox();
    expect(header!.height).toBeLessThanOrEqual(60);

    await mainNav(page).getByRole('link', { name: 'Reports' }).click();
    await expect(page).toHaveURL(/\/reports$/);
    await expect(mainNav(page).getByRole('link', { name: 'Reports' })).toHaveAttribute('aria-current', 'page');
  });

  test('on desktop the Administrator sees the Users link only', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await loginAs(page, 'admin@example.test', /\/admin\/users$/);

    await expect(mainNav(page).getByRole('link')).toHaveText(['Users']);
    await expect(mainNav(page).getByRole('link', { name: 'Users' })).toHaveAttribute('aria-current', 'page');
  });

  test('at 360 px the Menu button opens the links, a followed link closes the menu, and so do Escape and a click outside', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await loginAs(page, 'alice@example.test', /\/$/);

    // Closed: only the logo and the Menu button; the bar is one row.
    await expect(menuButton(page)).toHaveAttribute('aria-expanded', 'false');
    await expect(mainNav(page)).toBeHidden();
    const header = await page.getByRole('banner').boundingBox();
    expect(header!.height).toBeLessThanOrEqual(64);

    // Open: every link, the user and Log out, nothing overflowing.
    await menuButton(page).click();
    await expect(menuButton(page)).toHaveAttribute('aria-expanded', 'true');
    for (const name of USER_LINKS) {
      const link = mainNav(page).getByRole('link', { name, exact: true });
      await expect(link).toBeVisible();
      const box = await link.boundingBox();
      expect(box!.height, `${name} is a comfortable tap target`).toBeGreaterThanOrEqual(44);
    }
    await expect(page.getByRole('banner').getByText('Alice User')).toBeVisible();
    await expect(page.getByRole('banner').getByRole('button', { name: 'Log out' })).toBeVisible();
    await expectNoHorizontalOverflow(page);

    // A followed link navigates and closes the menu.
    await mainNav(page).getByRole('link', { name: 'Loans' }).click();
    await expect(page).toHaveURL(/\/loans$/);
    await expect(menuButton(page)).toHaveAttribute('aria-expanded', 'false');
    await expect(mainNav(page)).toBeHidden();

    // The link to the current page also closes it.
    await menuButton(page).click();
    await expect(mainNav(page).getByRole('link', { name: 'Loans' })).toHaveAttribute('aria-current', 'page');
    await mainNav(page).getByRole('link', { name: 'Loans' }).click();
    await expect(mainNav(page)).toBeHidden();

    // Escape closes it and puts focus back on the Menu button.
    await menuButton(page).click();
    await expect(mainNav(page)).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(mainNav(page)).toBeHidden();
    await expect(menuButton(page)).toBeFocused();

    // A click outside the bar closes it.
    await menuButton(page).click();
    await expect(mainNav(page)).toBeVisible();
    await page.mouse.click(180, 700);
    await expect(mainNav(page)).toBeHidden();
    await expect(page).toHaveURL(/\/loans$/);
  });

  test('at 360 px the Administrator menu holds Users and Log out, and Log out works from it', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await loginAs(page, 'admin@example.test', /\/admin\/users$/);

    await menuButton(page).click();
    await expect(mainNav(page).getByRole('link')).toHaveText(['Users']);
    await page.getByRole('banner').getByRole('button', { name: 'Log out' }).click();
    await expect(page).toHaveURL(/\/login$/);
  });

  test('Skip to content is the first stop for the keyboard and moves focus to the page', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await loginAs(page, 'alice@example.test', /\/$/);

    await page.keyboard.press('Tab');
    const skip = page.getByRole('link', { name: 'Skip to content' });
    await expect(skip).toBeFocused();
    await expect(skip).toBeInViewport();
    await page.keyboard.press('Enter');
    await expect(page.locator('main#main')).toBeFocused();
  });
});
