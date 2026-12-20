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
  await page.route('**/brand/all', route => route.fulfill({ json: [...brands, ...Array.from({ length: 10 }, (_, index) => ({ id: index + 10, name: 'Brand ' + index, imageUrl: '', priority: 3 }))] }));
  await page.route('**/category/all', route => route.fulfill({ json: [{ id: 1, name: 'Food' }] }));
  await page.route('**/subcategory/all', route => route.fulfill({ json: [{ id: 1, name: 'Dry food', categoryId: 1 }] }));
  await page.route('**/unit/all', route => route.fulfill({ json: [{ id: 1, name: 'Pack' }] }));
  const product = { id: 1, name: 'Good food', descriptionHtml: '<b>Delicious food</b>',
    brandId: 2, baseUnitId: 1, subCategoryId: 1, productStockType: 'SHARED', imageUrl: '', priority: 0 };
  let saved = false;
  let attempts = 0;
  await page.route('**/product/search?*', route => route.fulfill({
    json: { content: saved ? [product] : [], totalPages: saved ? 1 : 0, totalElements: saved ? 1 : 0 },
  }));
  await page.route('**/admin/product/save', route => {
    if (++attempts === 1) return route.fulfill({ status: 413 });
    saved = true;
    return route.fulfill({ json: product });
  });
  await page.route('**/admin/product/update', route => {
    product.name = 'Everyday food';
    return route.fulfill({ json: product });
  });
  await page.goto('http://127.0.0.1:4301/brand');
  await expect(page.getByText('Acme', { exact: true })).toBeVisible();
  await page.goto('http://127.0.0.1:4301/product');
  await expect(page.getByRole('searchbox', { name: 'Search products' })).toBeVisible();
  await page.getByText('Filters', { exact: true }).click();
  const filters = page.locator('.product-filters-panel');
  await filters.getByRole('button', { name: 'Category', exact: true }).click();
  await filters.getByRole('option', { name: 'Food', exact: true }).click();
  await expect(filters.getByRole('button', { name: 'Category', exact: true })).toContainText('Food');
  await page.getByRole('button', { name: 'Add product' }).click();
  await expect(page.getByRole('heading', { name: 'Add product' })).toBeFocused();
  const save = page.getByRole('button', { name: 'Save product', exact: true });
  await expect(save).toBeInViewport();
  await save.click();
  await expect(page.getByRole('alert')).toHaveText('Enter a product name.');
  await page.locator('input[name=name]').fill('Good food');
  const form = page.locator('form.editor');
  await form.getByRole('button', { name: 'Brand', exact: true }).click();
  await form.getByRole('combobox', { name: 'Search' }).fill('acme');
  await expect(form.getByRole('option')).toHaveCount(1);
  await form.getByRole('option', { name: 'Acme' }).click();
  await expect(form.getByRole('button', { name: 'Brand', exact: true })).toContainText('Acme');
  await form.getByRole('button', { name: 'Base unit', exact: true }).click();
  await expect(form.getByRole('combobox', { name: 'Search' })).toHaveCount(0);
  await form.getByRole('option', { name: 'Pack' }).click();
  await form.getByRole('button', { name: 'Subcategory', exact: true }).click();
  await page.getByRole('option', { name: /Dry food/ }).click();
  await form.getByText('More formatting', { exact: true }).click();
  await expect(form.getByRole('button', { name: 'Remove formatting' })).toBeVisible();
  await form.getByText('More formatting', { exact: true }).click();
  const editor = page.locator('.rich-editor');
  await editor.fill('Delicious food');
  await editor.press('Control+a');
  await page.getByRole('button', { name: 'Bold', exact: true }).click();
  await expect(editor.locator('b, strong')).toHaveText('Delicious food');
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAACklEQVR42mMAAQAABQABoKWKfQAAAABJRU5ErkJggg==', 'base64');
  const imageInput = form.getByRole('button', { name: 'Product image', exact: true });
  await imageInput.setInputFiles({ name: 'food.png', mimeType: 'image/png', buffer: png });
  await expect(form.getByRole('img', { name: 'Product image preview' })).toHaveAttribute('src', /^blob:/);
  await save.click();
  await expect(form.getByRole('alert')).toHaveText('The image is too large. Choose a smaller file.');
  await expect(page.locator('input[name=name]')).toHaveValue('Good food');
  await imageInput.setInputFiles({ name: 'resized.png', mimeType: 'image/png', buffer: png });
  const sent = page.waitForRequest(request => request.url().endsWith('/admin/product/save') && request.method() === 'POST');
  await save.click();
  const body = (await sent).postData() ?? '';
  expect(body).toContain('name="brandId"');
  expect(body).toContain('<b>Delicious food</b>');
  expect(body).toContain('filename="resized.png"');
  await expect(page.getByText('Product saved.', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Add product' })).toBeFocused();
  await page.getByRole('button', { name: 'Edit', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Edit product' })).toBeFocused();
  await expect(editor.locator('b, strong')).toHaveText('Delicious food');
  await form.getByRole('textbox', { name: 'Name', exact: true }).fill('Everyday food');
  const updated = page.waitForRequest(request => request.url().endsWith('/admin/product/update') && request.method() === 'PUT');
  await save.click();
  const updateBody = (await updated).postData() ?? '';
  expect(updateBody).toContain('name="id"');
  expect(updateBody).not.toContain('name="image"');
  await expect(page.getByText('Everyday food', { exact: true }).filter({ visible: true })).toBeVisible();
  await expect(filters.getByRole('button', { name: 'Category', exact: true })).toContainText('Food');
});

test('multiple brand filtering and safe related-product detail', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('language', 'en'));
  await page.route('**/store-settings/load', route => route.fulfill({ json: {} }));
  await page.route('**/category/all', route => route.fulfill({ json: [] }));
  await page.route('**/subcategory/all', route => route.fulfill({ json: [] }));
  await page.route('**/brand/all', route => route.fulfill({ json: brands }));
  await page.route('**/product/card?*', route => route.fulfill({ json: { content: [card], totalElements: 1, totalPages: 1, number: 0 } }));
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
  await expect(page.getByText('Currently unavailable')).toBeVisible();
  await page.getByRole('button', { name: 'Related products', exact: true }).click();
  await expect(page.locator('#related-products')).toBeFocused();
  await expect(page.locator('.pet-detail-brand')).toContainText('Acme');
  await expect(page.locator('.rich-description h2')).toHaveCSS('color', 'rgb(255, 0, 0)');
  await expect(page.locator('.rich-description li')).toHaveText('Healthy');
  await expect(page.locator('.rich-description img')).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Related products' })).toBeVisible();
  await expect(page.getByRole('link', { name: /Other food/ })).toBeVisible();
});

test('sign-in restores the chosen product variant', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('language', 'en'));
  await page.route('**/store-settings/load', route => route.fulfill({ json: {} }));
  await page.route('**/product/details/5', route => route.fulfill({ json: {
    id: 5, name: 'Food', stockType: 'VARIANT', productVariantDetails: [
      { id: 11, name: 'Small', stock: 5, price: 10, salePrice: null },
      { id: 12, name: 'Large', stock: 5, price: 20, salePrice: null },
    ],
  } }));
  await page.route('**/product/card/related/5?*', route => route.fulfill({ json: { content: [] } }));
  await page.route('**/auth/store/login', route => route.fulfill({ json: { accessToken: 'test-customer-token' } }));
  await page.route('**/cart/me', route => route.fulfill({ json: { items: [] } }));
  await page.goto('http://127.0.0.1:4300/product/5');
  await page.locator('.pet-detail-option summary').click();
  await page.getByRole('button', { name: 'Large' }).click();
  await page.locator('a.pet-detail-action').click();
  await page.locator('input[formControlName=identifier]').fill('customer');
  await page.locator('input[formControlName=password]').fill('example');
  await page.locator('button[type=submit]').click();
  await expect(page.locator('.pet-detail-option summary')).toHaveText('Large');
  await expect(page.locator('.pet-detail-price')).toHaveText('20 IRR');
  await expect(page.locator('button.pet-detail-action')).toBeEnabled();
});

test('the same catalog price stays in rials across storefront languages', async ({ page }) => {
  await page.route('**/store-settings/load', route => route.fulfill({ json: {} }));
  await page.route('**/category/all', route => route.fulfill({ json: [] }));
  await page.route('**/subcategory/all', route => route.fulfill({ json: [] }));
  await page.route('**/brand/all', route => route.fulfill({ json: [] }));
  await page.route('**/product/card?*', route => route.fulfill({ json: {
    content: [{ ...card, basePrice: 110000 }], totalPages: 1, totalElements: 1, number: 0,
  } }));
  await page.goto('http://127.0.0.1:4300/products');
  for (const language of ['fa', 'en', 'fr', 'es']) {
    await page.evaluate(lang => localStorage.setItem('language', lang), language);
    await page.reload();
    const amount = new Intl.NumberFormat(language).format(110000);
    await expect(page.locator('.pet-price')).toHaveText(amount + (language === 'fa' ? ' ریال' : ' IRR'));
  }
});
