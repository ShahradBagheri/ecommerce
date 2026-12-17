import { expect, test } from '@playwright/test';

test('cart quantity and showcase sizing on the storefront', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('language', 'en');
    localStorage.setItem('authToken', 'test-customer-token');
  });
  const cart = { userId: 1, items: [
    { id: 1, productName: 'Food', quantity: 3, pricePerUnit: 5, variantAmount: 1, unitName: 'pack' },
    { id: 2, productName: 'Toy', quantity: 2, pricePerUnit: 5, variantAmount: 1, unitName: 'pack' },
  ] };
  await page.route('**/store-settings/load', route => route.fulfill({ json: {} }));
  await page.route('**/category/all', route => route.fulfill({ json: [] }));
  await page.route('**/subcategory/all', route => route.fulfill({ json: [] }));
  await page.route('**/product/card/**', route => route.fulfill({ json: { content: [] } }));
  await page.route('**/showcase-item/all', route => route.fulfill({ json: [false, true, false, true, true].map((mini, index) => ({
    id: index + 1, priority: index, mini, imageUrl: '/home/pet-food.jpg',
  })) }));
  await page.route('**/cart/me', route => route.fulfill({ json: cart }));
  await page.route('**/cart/item/*', route => {
    if (route.request().method() === 'PUT') {
      const quantity = Number(new URL(route.request().url()).searchParams.get('quantity'));
      if (quantity > 4) return route.fulfill({ status: 400, json: { message: 'Requested quantity is greater than available stock' } });
      cart.items[0].quantity = quantity;
      cart.items[0].pricePerUnit = 6;
      return route.fulfill({ json: cart });
    }
    cart.items = cart.items.filter(item => !route.request().url().endsWith('/' + item.id));
    return route.fulfill({ json: cart });
  });
  await page.goto('http://127.0.0.1:4300/');
  const badge = page.locator('.pet-header .pet-cart-count');
  await expect(badge).toHaveText('5');
  const slots = page.locator('.pet-showcase-slot');
  await expect(slots).toHaveCount(4);
  const normal = (await slots.nth(0).locator('a').boundingBox())!;
  const pair = (await slots.nth(1).boundingBox())!;
  const mini = (await slots.nth(1).locator('a').first().boundingBox())!;
  const odd = (await slots.nth(3).locator('a').boundingBox())!;
  expect(Math.abs(normal.width - pair.width)).toBeLessThan(1);
  expect(Math.abs(normal.height - mini.height)).toBeLessThan(1);
  expect(Math.abs(2 * mini.width + 12 - normal.width)).toBeLessThan(1);
  expect(Math.abs(odd.width - mini.width)).toBeLessThan(1);
  await page.locator('.pet-header .pet-icon-button').last().click();
  const increase = page.getByRole('button', { name: 'Increase quantity Food' });
  await increase.click();
  await expect(badge).toHaveText('6');
  await expect(page.locator('.pet-cart-item-price').first()).toHaveText('24 IRR');
  await expect(page.locator('.pet-cart-summary')).toContainText('34 IRR');
  await increase.click();
  await expect(page.getByRole('alert')).toContainText('Not enough stock');
  await expect(page.locator('.pet-cart-summary')).toContainText('34 IRR');
  await page.getByRole('button', { name: 'Decrease quantity Food' }).click();
  await expect(page.locator('.pet-cart-summary')).toContainText('28 IRR');
  await page.getByRole('button', { name: 'Remove Food' }).click();
  await expect(badge).toHaveText('2');
  await page.getByRole('button', { name: 'Remove Toy' }).click();
  await expect(badge).toHaveCount(0);
});
