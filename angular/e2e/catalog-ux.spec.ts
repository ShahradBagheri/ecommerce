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
  await page.route('**/showcase/all', route => route.fulfill({ json: [] }));
  await page.route('**/product/card**', route => {
    const content = new URL(route.request().url()).searchParams.get('name') === 'missing' ? [] : cards;
    return route.fulfill({ json: { content, totalElements: content.length, totalPages: 1, number: 0 } });
  });
});

test('category menu reveals subcategories and opens filtered results', async ({ page }, testInfo) => {
  const dryFood = { id: 8, name: 'Dry food', categoryId: 2, priority: 1 };
  await page.addInitScript(() => localStorage.setItem('language', 'en'));
  await page.route('**/category/all', route => route.fulfill({ json: [
    { id: 1, name: 'Cats', priority: 1, subcategories: [] },
    { id: 2, name: 'Dogs', priority: 2, subcategories: [dryFood] },
  ] }));
  await page.route('**/subcategory/all', route => route.fulfill({ json: [dryFood] }));
  await page.goto('http://127.0.0.1:4300/');

  const trigger = page.getByRole('button', { name: 'Categories', exact: true });
  const desktop = testInfo.project.name === 'desktop';
  const panel = desktop
    ? page.locator('#pet-category-panel')
    : page.getByRole('dialog', { name: 'Categories', exact: true });
  await expect(panel).toBeHidden();
  await trigger.focus();
  await page.keyboard.press('Enter');
  if (desktop) await expect(trigger).toHaveAttribute('aria-expanded', 'true');
  await expect(panel).toBeVisible();
  await panel.getByRole('button', { name: 'Cats' }).focus();
  await page.keyboard.press('Escape');
  await expect(panel).toBeHidden();
  await expect(trigger).toBeFocused();

  const dogs = panel.getByRole('button', { name: 'Dogs' });
  if (desktop) {
    const header = page.getByRole('banner');
    const top = (await header.boundingBox())!.y;
    expect(top).toBeGreaterThan(0);
    await page.evaluate(() => window.scrollTo(0, 360));
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
    expect((await header.boundingBox())?.y).toBe(top);
    await trigger.hover();
    await expect(panel).toBeVisible();
    await page.getByRole('banner').getByRole('link', { name: 'Products', exact: true }).hover();
    await expect(panel).toBeHidden();
    await trigger.hover();
    await dogs.hover();
  } else {
    const scrollArea = page.locator('.pet-home');
    await scrollArea.evaluate(el => el.scrollTo(0, 360));
    await expect(page.getByRole('banner')).not.toBeInViewport();
    await scrollArea.evaluate(el => el.scrollTo(0, 0));
    await trigger.click();
    await expect(panel.getByRole('button', { name: 'Close', exact: true })).toBeFocused();
    await panel.getByRole('button', { name: 'Close', exact: true }).click();
    await expect(panel).toBeHidden();
    await expect(trigger).toBeFocused();
    await trigger.click();
    await dogs.click();
  }
  await expect(dogs).toHaveAttribute('aria-pressed', 'true');
  const products = page.waitForRequest(request => {
    const params = new URL(request.url()).searchParams;
    return params.get('categoryId') === '2' && params.get('subcategoryId') === '8';
  });
  await panel.getByRole('link', { name: 'Dry food' }).click();
  await expect(page).toHaveURL(/\/products\?category=2&subcategory=8$/);
  await products;
  await expect(panel).toBeHidden();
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

test('cards distinguish sale, stock and missing images without obscuring names', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('language', 'en'));
  await page.route('**/product/card?*', route => route.fulfill({ json: {
    content: [cards[0], { ...cards[1], productImageUrl: '/missing.jpg' }, { ...cards[2], salePrice: 100 }, { ...cards[3], productImageUrl: '' }],
    totalElements: 4, totalPages: 1, number: 0,
  } }));
  await page.route('**/missing.jpg', route => route.fulfill({ status: 404 }));
  await page.goto('http://127.0.0.1:4300/products');
  const products = page.locator('.pet-product');
  await expect(products.locator('.pet-discount')).toHaveText('-12%');
  await expect(products.first().locator('del')).toHaveText('125,000,000 IRR');
  await expect(products.first().locator('.pet-placeholder')).toBeHidden();
  await expect(products.nth(1).locator('.pet-placeholder')).toBeVisible();
  await expect(products.nth(2).locator('.pet-stock-badge')).toHaveText('Out of Stock');
  await expect(products.nth(2).locator('.pet-price')).toHaveCount(0);
  await expect(products.nth(3).locator('.pet-placeholder')).toBeVisible();
  await expect(products.first()).toHaveAttribute('href', '/product/1');
});

test('footer shows store details, uses the four Persian feature labels and returns to the header', async ({ page }) => {
  await page.route('**/store-settings/load', route => route.fulfill({ json: { storeTelephone: '02112345678', storeEmail: 'shop@example.com' } }));
  await page.goto('http://127.0.0.1:4300/products');
  const footer = page.locator('.pet-footer');
  await expect(footer.locator('li')).toHaveText([
    'ارسال ایمن', 'پشتیبانی ۲۴ ساعته', 'ضمانت اصل بودن کالا', 'ضمانت بازگشت وجه',
  ]);
  const columns = await footer.locator('.pet-benefits ul').evaluate(el => getComputedStyle(el).gridTemplateColumns.split(' ').length);
  expect(columns).toBe(page.viewportSize()!.width < 700 ? 2 : 4);
  await expect(footer.locator('a[href^="tel:"]')).toHaveAttribute('href', 'tel:02112345678');
  await expect(footer.locator('a[href^="mailto:"]')).toHaveAttribute('href', 'mailto:shop@example.com');
  await footer.getByRole('button').click();
  await expect(page.locator('.pet-header')).toBeInViewport();
  await expect.poll(() => page.evaluate(() => window.scrollY + document.querySelector('.pet-home')!.scrollTop)).toBe(0);
  await page.evaluate(() => document.fonts.ready);
  await footer.scrollIntoViewIfNeeded();
  expect(await footer.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
});
