import { expect, test } from '@playwright/test';

const cards = ['Cat food', 'Chicken and rice for adult dogs', 'Salmon treats', 'Puppy food', 'Toy'].map((productName, index) => ({
  productId: index + 1, productName, productImageUrl: 'http://127.0.0.1:4300/home/pet-food.jpg',
  basePrice: 125000000, salePrice: index === 0 ? 110000000 : null, hasStock: index !== 2,
}));

test.beforeEach(async ({ page }) => {
  await page.route('**/store-settings/load', route => route.fulfill({ json: {} }));
  await page.route('**/category/all', route => route.fulfill({ json: [{ id: 1, name: 'Food' }] }));
  await page.route('**/subcategory/all', route => route.fulfill({ json: [] }));
  await page.route('**/brand/all', route => route.fulfill({ json: [{ id: 2, name: 'Paws' }, { id: 3, name: 'Acme' }] }));
  await page.route('**/showcase-item/all', route => route.fulfill({ json: [] }));
  await page.route('**/product/card**', route => {
    const content = new URL(route.request().url()).searchParams.get('name') === 'missing' ? [] : cards;
    return route.fulfill({ json: { content, totalElements: content.length, totalPages: 1, number: 0 } });
  });
});

test('filter changes retain unrelated choices and reset pagination', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('language', 'en'));
  await page.goto('http://127.0.0.1:4300/products?category=1&sort=new&brand=2,3&page=2');
  await expect(page.locator('.pet-results')).toContainText('Results · 5');
  await page.getByRole('link', { name: 'Remove filter Acme' }).click();
  await expect(page.locator('.pet-chip')).toHaveCount(3);
  expect(new URL(page.url()).searchParams.has('page')).toBe(false);
  await page.getByRole('button', { name: 'Filters', exact: true }).click();
  await page.getByRole('button', { name: 'Clear brands' }).click();
  await expect(page.getByRole('button', { name: 'Clear brands' })).toBeDisabled();
  await page.getByRole('button', { name: 'Apply filters' }).click();
  await expect(page.locator('.pet-filter-dialog')).toBeHidden();
  await expect(page.locator('.pet-chip')).toHaveText(['Food', 'New Products']);
  await page.getByRole('button', { name: 'Filters', exact: true }).click();
  await page.getByRole('button', { name: 'Reset all filters' }).click();
  await expect(page.getByRole('button', { name: 'Reset all filters' })).toBeDisabled();
  await page.getByRole('button', { name: 'Apply filters' }).click();
  await expect(page.locator('.pet-filter-dialog')).toBeHidden();
  await expect(page.locator('.pet-chip')).toHaveCount(0);
  await page.locator('input[type=search]').fill('missing');
  await page.locator('input[type=search]').press('Enter');
  await expect(page.locator('.pet-results')).toContainText('Results · 0');
  await page.getByRole('link', { name: 'Show all products' }).click();
  await expect(page.locator('.pet-product')).toHaveCount(5);
});

test('Persian shelves align prices and keep focused products above mobile navigation', async ({ page }) => {
  await page.goto('http://127.0.0.1:4300/');
  const shelf = page.locator('.pet-section').filter({ has: page.locator('.pet-products') }).first();
  await expect(shelf.locator('.pet-section-head .pet-more')).toHaveAttribute('href', '/products?sort=popular');
  await page.evaluate(() => document.fonts.ready);
  const prices = shelf.locator('.pet-price');
  expect((await prices.first().boundingBox())!.y).toBeCloseTo((await prices.nth(1).boundingBox())!.y, 0);
  expect(await prices.first().evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
  const last = shelf.locator('.pet-product').last();
  await shelf.locator('.pet-product').nth(cards.length - 2).focus();
  await page.keyboard.press('Tab');
  await expect(last).toBeFocused();
  await expect(last).toBeInViewport({ ratio: 0.99 });
  const nav = await page.locator('.pet-bottom-nav').first().boundingBox();
  const box = (await last.boundingBox())!;
  if (nav) expect(box.y + box.height).toBeLessThan(nav.y);
});

test('Persian login accepts phone, email and Persian usernames in reading order', async ({ page }) => {
  await page.goto('http://127.0.0.1:4300/login');
  const field = page.locator('input[autocomplete=username]');
  await expect(field).toHaveAttribute('placeholder', 'you@example.com');
  for (const value of ['+989123456789', '۰۹۱۲۳۴۵۶۷۸۹', 'you@example.com']) {
    await field.fill(value);
    await expect(field).toHaveCSS('direction', 'ltr');
  }
  await field.fill('کاربر');
  await expect(field).toHaveCSS('direction', 'rtl');
});
