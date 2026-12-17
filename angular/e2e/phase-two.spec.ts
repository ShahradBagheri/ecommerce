import { expect, test } from '@playwright/test';

const brands = [
  { id: 2, name: 'Acme', imageUrl: '/home/pet-food.jpg', priority: 1 },
  { id: 3, name: 'Paws', imageUrl: '/home/pet-food.jpg', priority: 2 },
];
const card = { productId: 5, productName: 'Related food', productImageUrl: '', basePrice: 10, salePrice: null, hasStock: true };

test('brand assignment and formatted product description in admin', async ({ page }) => {
  await page.addInitScript(() => { localStorage.setItem('adminAuthToken', 'admin-test'); localStorage.setItem('adminLanguage', 'en'); });
  await page.route('**/auth/validate', route => route.fulfill({ body: 'OK' }));
  await page.route('**/store-settings/load', route => route.fulfill({ json: {} }));
  await page.route('**/brand/all', route => route.fulfill({ json: brands }));
  await page.route('**/category/all', route => route.fulfill({ json: [{ id: 1, name: 'Food' }] }));
  await page.route('**/subcategory/all', route => route.fulfill({ json: [{ id: 1, name: 'Dry food', categoryId: 1 }] }));
  await page.route('**/unit/all', route => route.fulfill({ json: [{ id: 1, name: 'Pack' }] }));
  await page.route('**/product/search?*', route => route.fulfill({ json: { content: [], totalPages: 0, totalElements: 0 } }));
  await page.route('**/admin/product/save', route => route.fulfill({ json: { id: 1 } }));
  await page.goto('http://127.0.0.1:4301/brand');
  await expect(page.getByText('Acme', { exact: true })).toBeVisible();
  await page.goto('http://127.0.0.1:4301/product');
  await page.getByRole('button', { name: 'Add new' }).click();
  await page.locator('input[name=name]').fill('Good food');
  await page.locator('select[name=brandId]').selectOption({ label: 'Acme' });
  await page.locator('select[name=baseUnitId]').selectOption({ label: 'Pack' });
  await page.locator('select[name=subCategoryId]').selectOption({ index: 1 });
  const editor = page.locator('.rich-editor');
  await editor.fill('Delicious food');
  await editor.press('Control+a');
  await page.getByRole('button', { name: 'Bold', exact: true }).click();
  await expect(editor.locator('b, strong')).toHaveText('Delicious food');
  await page.locator('input[type=file]').setInputFiles({ name: 'food.png', mimeType: 'image/png', buffer: Buffer.from('mock') });
  const sent = page.waitForRequest(request => request.url().endsWith('/admin/product/save') && request.method() === 'POST');
  await page.getByRole('button', { name: 'Create', exact: true }).click();
  const body = (await sent).postData() ?? '';
  expect(body).toContain('name="brandId"');
  expect(body).toContain('<b>Delicious food</b>');
});

test('multiple brand filtering and safe related-product detail', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('language', 'en'));
  await page.route('**/store-settings/load', route => route.fulfill({ json: {} }));
  await page.route('**/category/all', route => route.fulfill({ json: [] }));
  await page.route('**/subcategory/all', route => route.fulfill({ json: [] }));
  await page.route('**/brand/all', route => route.fulfill({ json: brands }));
  await page.route('**/product/card?*', route => route.fulfill({ json: { content: [card], totalPages: 1, number: 0 } }));
  await page.route('**/product/details/5', route => route.fulfill({ json: {
    id: 5, name: 'Related food', brand: brands[0], description: 'Food', descriptionHtml: '<h2 style="color:#ff0000">Food</h2><ul><li>Healthy</li></ul><img src=x onerror="alert(1)">', stock: 5, productVariantDetails: [],
  } }));
  await page.route('**/product/card/related/5?*', route => route.fulfill({ json: { content: [{ ...card, productId: 6, productName: 'Other food' }] } }));
  await page.goto('http://127.0.0.1:4300/products');
  await page.getByRole('button', { name: 'Filters' }).click();
  await page.getByLabel('Acme', { exact: true }).check();
  await page.getByLabel('Paws', { exact: true }).check();
  const filtered = page.waitForRequest(request => new URL(request.url()).searchParams.get('brandIds') === '2,3');
  await page.getByRole('button', { name: 'Apply filters', exact: true }).click();
  await filtered;
  await page.getByRole('link', { name: /Related food/ }).click();
  await expect(page.locator('.pet-detail-brand')).toContainText('Acme');
  await expect(page.locator('.rich-description h2')).toHaveCSS('color', 'rgb(255, 0, 0)');
  await expect(page.locator('.rich-description li')).toHaveText('Healthy');
  await expect(page.locator('.rich-description img')).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Related products' })).toBeVisible();
  await expect(page.getByRole('link', { name: /Other food/ })).toBeVisible();
});
