import { expect, test } from './fixtures';

test('customer registers, shops, checks out and tracks an order to delivery', async ({ page, isMobile }) => {
  // 1–2. Register (signs in).
  await page.goto('/register');
  await page.getByRole('textbox', { name: 'Your name', exact: true }).fill('Asha Patil');
  await page.getByRole('textbox', { name: 'Email', exact: true }).fill('asha@example.com');
  await page.getByRole('textbox', { name: 'Create a password', exact: true }).fill('freshveg123');
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page).toHaveURL(/\/account$/);

  // 3. Search for produce.
  await page.getByRole('button', { name: 'Search produce' }).click();
  await page.getByRole('combobox', { name: 'Search produce' }).fill('tomato');
  await page.getByRole('option', { name: /Desi Tomatoes/ }).click();

  // 4–5. Product detail, choose a pack and add to basket.
  await expect(page.getByRole('heading', { level: 1, name: 'Desi Tomatoes' })).toBeVisible();
  await page.locator('fieldset').getByText('1 kg', { exact: true }).click();
  await page.getByRole('button', { name: 'Increase Quantity' }).click();
  await page.getByRole('button', { name: /Add to basket · ₹120/ }).click();
  await expect(page.getByRole('status').filter({ hasText: 'added to your basket' })).toBeVisible();
  await page.goto('/product/red-apples');
  await page.locator('fieldset').getByText('1 kg', { exact: true }).click();
  await page.getByRole('button', { name: /Add to basket · ₹245/ }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Red Apples' })).toBeVisible();

  // 6. Check serviceability for an unserviceable then a serviceable PIN.
  await page.getByRole('button', { name: /Check PIN/ }).click();
  const pinDialog = page.getByRole('dialog', { name: 'Where should we deliver?' });
  await pinDialog.getByRole('textbox', { name: 'PIN code', exact: true }).fill('560001');
  await pinDialog.getByRole('button', { name: 'Check delivery' }).click();
  await expect(pinDialog.getByText(/don't deliver to 560001/)).toBeVisible();
  await pinDialog.getByRole('textbox', { name: 'PIN code', exact: true }).fill('482002');
  await pinDialog.getByRole('button', { name: 'Check delivery' }).click();
  await expect(pinDialog.getByText(/we deliver to 482002/i)).toBeVisible();
  await pinDialog.getByRole('button', { name: 'Close' }).click();

  // 8. Apply a valid coupon in the basket.
  await page
    .getByRole('button', { name: /^Basket, 3 items/ })
    .first()
    .click();
  const basket = page.getByRole('dialog', { name: 'Your basket' });
  await basket.getByRole('textbox', { name: 'Promo code', exact: true }).fill('FARM10');
  await basket.getByRole('button', { name: 'Apply' }).click();
  await expect(basket.getByText('−₹37')).toBeVisible();
  await basket.getByRole('button', { name: /Continue to checkout/ }).click();

  // Address.
  await expect(page.getByRole('heading', { name: 'Checkout' })).toBeVisible();
  await page.getByRole('textbox', { name: 'Full name', exact: true }).fill('Asha Patil');
  await page.getByRole('textbox', { name: 'Mobile number', exact: true }).fill('9876543210');
  await page
    .getByRole('textbox', { name: 'House, street and area', exact: true })
    .fill('12 Lane 4, Napier Town');
  await page.getByRole('textbox', { name: 'PIN code', exact: true }).fill('482002');
  await page.getByRole('button', { name: 'Save and use this address' }).click();
  await expect(page.getByText(/we deliver to 482002/i)).toBeVisible();
  await page.getByRole('button', { name: /Continue to delivery slot/ }).click();

  // 7. Choose a delivery slot (first open one).
  await page.locator('input[name="slot"]:not([disabled])').first().check();
  await page.getByRole('button', { name: /Continue to review/ }).click();

  // 9–10. Place the order (cash on delivery in demo mode).
  await page.getByRole('button', { name: /Place order · ₹362/ }).click();
  await expect(page.getByRole('heading', { name: /your order is confirmed/i })).toBeVisible();

  // 11. Inventory was reserved: 1 kg tomatoes dropped by 2.
  const stock = await page.evaluate(
    () => JSON.parse(localStorage.getItem('farmora:v2:state')!).stock['1-1kg'],
  );
  expect(stock).toBe(38);

  // 12–15. Simulated fulfilment and tracking timeline.
  for (const step of ['Being prepared', 'Packed', 'Out for delivery', 'Delivered']) {
    await page.getByRole('button', { name: 'Simulate next step' }).click();
    await expect(page.locator('[aria-current="step"]')).toContainText(step);
  }

  // 16. Completed order in account history.
  await page.goto('/account/orders');
  await expect(page.getByText('Delivered')).toBeVisible();
  if (!isMobile) await expect(page.getByRole('navigation', { name: 'Account' })).toBeVisible();
});

test('guards: empty checkout, sold-out product and protected pages', async ({ page }) => {
  await page.goto('/checkout');
  await expect(page).toHaveURL(/\/login\?next=%2Fcheckout/);
  await page.goto('/product/pomegranate');
  await expect(page.getByRole('button', { name: 'Currently unavailable' })).toBeDisabled();
});

test('legacy hash links redirect to the new routes', async ({ page }) => {
  await page.goto('/#/product/3');
  await expect(page).toHaveURL(/\/product\/red-onions$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Red Onions' })).toBeVisible();
});
