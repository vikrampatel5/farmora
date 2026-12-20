import AxeBuilder from '@axe-core/playwright';
import { expect, test } from './fixtures';

// Axe reads colours as they are drawn, so a card still fading in fails contrast at random.
// The site turns animations off for reduced motion; scan with that on to see final colours.
test.use({ reducedMotion: 'reduce' });

const pages = [
  '/',
  '/shop',
  '/product/desi-tomatoes',
  '/collections',
  '/daily-basket',
  '/farms',
  '/harvest',
  '/seasons',
  '/recipes/garden-vegetable-soup',
  '/support',
  '/login',
  '/policy/privacy',
];

for (const path of pages) {
  test(`no serious accessibility violations on ${path}`, async ({ page }) => {
    await page.goto(path);
    await page.locator('main h1').first().waitFor();
    await page.waitForLoadState('networkidle');
    const results = await new AxeBuilder({ page: page as never })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
      .analyze();
    const serious = results.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
    expect(
      serious.map(
        (v) =>
          `${v.id}: ${v.nodes
            .map((n) => n.target.join(' '))
            .slice(0, 3)
            .join(', ')}`,
      ),
    ).toEqual([]);
  });
}

test('pages do not scroll sideways on a phone', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'mobile only');
  // The test phone's own width, then 320px for the smallest phones still in use.
  for (const width of [page.viewportSize()!.width, 320]) {
    await page.setViewportSize({ width, height: 700 });
    for (const path of ['/', '/shop', '/product/desi-tomatoes', '/daily-basket', '/checkout', '/login']) {
      await page.goto(path);
      await page.locator('main h1').first().waitFor();
      // Compare with the device width: on a phone the layout viewport widens to fit content,
      // so innerWidth alone would hide the overflow.
      const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
      expect(scrollWidth, `${path} at ${width}px`).toBeLessThanOrEqual(width);
    }
  }
});
