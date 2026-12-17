import { expect, test } from '@playwright/test';

test('admin configures and disables sales fees independently', async ({ page }) => {
  await page.addInitScript(() => { localStorage.setItem('adminAuthToken', 'admin-test'); localStorage.setItem('adminLanguage', 'en'); });
  await page.route('**/auth/validate', route => route.fulfill({ body: 'OK' }));
  await page.route('**/store-settings/load', route => route.fulfill({ json: {} }));
  await page.route('**/admin/sale-settings/load', route => route.fulfill({ json: { shipping: { enabled: false, amount: 0 }, tax: { enabled: false, percentage: 0 } } }));
  await page.route('**/admin/sale-settings/update', route => route.fulfill({ json: route.request().postDataJSON() }));
  await page.goto('http://127.0.0.1:4301/sale-settings');
  await expect(page.getByLabel('Shipping amount')).toBeDisabled();
  await page.getByLabel('Enable shipping fee').check();
  await page.getByLabel('Shipping amount').fill('5.25');
  await page.getByLabel('Enable tax').check();
  await page.getByLabel('Tax percentage').fill('101');
  await expect(page.getByRole('button', { name: 'Save changes' })).toBeDisabled();
  await page.getByLabel('Tax percentage').fill('7.5');
  const saved = page.waitForRequest(request => request.url().endsWith('/admin/sale-settings/update'));
  await page.getByRole('button', { name: 'Save changes' }).click();
  expect((await saved).postDataJSON()).toEqual({ shipping: { enabled: true, amount: 5.25 }, tax: { enabled: true, percentage: 7.5 } });
  await expect(page.getByRole('status')).toContainText('Settings saved.');
  await page.getByLabel('Enable shipping fee').uncheck();
  await expect(page.getByLabel('Shipping amount')).toHaveValue('5.25');
});

test('checkout displays authoritative sale totals', async ({ page }) => {
  await page.addInitScript(() => { localStorage.setItem('authToken', 'customer-test'); localStorage.setItem('language', 'en'); });
  await page.route('**/profile/me', route => route.fulfill({ json: { username: 'Customer', email: 'customer@example.com', address: 'Street' } }));
  await page.route('**/delivery/availability', route => route.fulfill({ json: { timezone: 'Asia/Tehran', dates: [] } }));
  await page.route('https://tile.openstreetmap.org/**', route => route.fulfill({ status: 200, contentType: 'image/png', body: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZsAAAAASUVORK5CYII=', 'base64') }));
  await page.route('**/cart/me/checkout-quote', route => route.fulfill({ json: {
    cart: { userId: 1, items: [{ id: 1, productName: 'Pet food', quantity: 2, pricePerUnit: 5 }] },
    totals: { subtotal: 10, shippingAmount: 5.25, taxPercentage: 7.5, taxAmount: 0.75, totalPrice: 16 },
  } }));
  await page.goto('http://127.0.0.1:4300/checkout');
  await expect(page.locator('.checkout-summary')).toContainText('16 IRR');
  await expect(page.locator('.checkout-summary')).toContainText('5.25 IRR');
  await expect(page.locator('.checkout-summary')).toContainText('0.75 IRR');
});
