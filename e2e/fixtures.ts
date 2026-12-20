import { test as base, expect } from '@playwright/test';

/** Serves a placeholder for product photos so tests never depend on a third-party CDN. */
export const test = base.extend({
  page: async ({ page }, use) => {
    await page.route(/images\.unsplash\.com/, (route) =>
      route.fulfill({
        contentType: 'image/svg+xml',
        body: '<svg xmlns="http://www.w3.org/2000/svg" width="8" height="6"><rect width="8" height="6" fill="#829b65"/></svg>',
      }),
    );
    await page.route(/fonts\.(googleapis|gstatic)\.com/, (route) =>
      route.fulfill({ status: 200, contentType: 'text/css', body: '' }),
    );
    await use(page);
  },
});

export { expect };
