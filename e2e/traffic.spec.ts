import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';

test.use({
  reducedMotion: 'reduce',
  extraHTTPHeaders: { 'x-vercel-ip-country': 'IN', 'x-vercel-ip-city': 'Jabalpur' },
});

/** Counting skips automated browsers; pretend to be a person for these tests. */
const asPerson = (page: Page) =>
  page.addInitScript(() => Object.defineProperty(navigator, 'webdriver', { get: () => false }));

test('a visit reaches the private traffic dashboard', async ({ page, browser, contextOptions, isMobile }) => {
  await asPerson(page);
  const counted = page.waitForResponse((r) => r.url().endsWith('/api/visits'));
  await page.goto('/product/desi-tomatoes?utm_source=whatsapp&utm_campaign=diwali');
  await page.getByRole('heading', { level: 1, name: 'Desi Tomatoes' }).waitFor();
  expect((await counted).status()).toBe(204);

  const context = await browser.newContext({ ...contextOptions, reducedMotion: 'reduce' });
  const owner = await context.newPage();
  await asPerson(owner);
  await owner.goto('/admin/traffic');
  const password = owner.getByLabel('Dashboard password');
  await password.fill('wrong password here');
  await owner.getByRole('button', { name: 'Open the dashboard' }).click();
  await expect(owner.getByText("That password isn't right.")).toBeVisible();
  await password.fill('farmora-local-dev');
  await owner.getByRole('button', { name: 'Open the dashboard' }).click();

  await expect(owner.getByRole('heading', { level: 1, name: 'Website traffic' })).toBeVisible();
  await expect(owner.getByText(/on the site now/)).toBeVisible();
  await owner.getByRole('button', { name: 'WhatsApp & chat' }).click();
  await expect(owner.getByRole('button', { name: /Remove filter Channel/ })).toBeVisible();
  await owner.getByRole('tab', { name: 'Campaigns' }).click();
  await expect(owner.getByRole('button', { name: 'diwali' })).toBeVisible();
  // The owner's own browser is left out from now on.
  await expect(owner.getByRole('button', { name: 'Count this browser' })).toBeVisible();

  const results = await new AxeBuilder({ page: owner as never })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
    .analyze();
  expect(
    results.violations
      .filter((v) => v.impact === 'serious' || v.impact === 'critical')
      .map((v) => `${v.id}: ${v.nodes[0]?.html}`),
  ).toEqual([]);
  if (isMobile) {
    const width = await owner.evaluate(() => [document.documentElement.scrollWidth, screen.width]);
    expect(width[0]).toBeLessThanOrEqual(width[1]!);
  }
  await context.close();
});

test('opting out on the privacy page stops counting', async ({ page }) => {
  await asPerson(page);
  await page.goto('/policy/privacy');
  const box = page.getByRole('checkbox', { name: /Include my visits/ });
  await box.uncheck();
  let sent = 0;
  page.on('request', (r) => {
    if (r.url().endsWith('/api/visits')) sent++;
  });
  await page.goto('/shop');
  await page.locator('main h1').first().waitFor();
  await page.waitForTimeout(2_500);
  expect(sent).toBe(0);
});
