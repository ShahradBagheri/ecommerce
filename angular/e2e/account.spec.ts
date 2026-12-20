import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.route('https://fonts.googleapis.com/**', route => route.abort());
});

test('admin deep link requires sign-in and adapts branding to the viewport', async ({ page }) => {
  await page.route('**/store-settings/load', route => route.fulfill({ json: {} }));
  await page.goto('http://127.0.0.1:4301/unit');
  await expect(page).toHaveURL(/\/signin$/);
  await expect(page.getByRole('heading', { name: 'Sign In' })).toBeVisible();
  await page.getByRole('button', { name: 'Switch to dark mode' }).click();
  await expect(page.locator('html')).toHaveClass(/dark/);
  await page.reload();
  await expect(page.locator('html')).toHaveClass(/dark/);
  await page.getByRole('button', { name: 'Switch to light mode' }).click();
  await expect(page.locator('html')).not.toHaveClass(/dark/);
  await page.getByRole('button', { name: 'Show password' }).click();
  await expect(page.locator('#password')).toHaveAttribute('type', 'text');
  if ((page.viewportSize()?.width ?? 0) > 600) await expect(page.locator('aside')).toBeVisible();
  else await expect(page.locator('aside')).toBeHidden();
});

test('admin dashboard widgets switch between light and dark mode', async ({ page }) => {
  await page.route('**/store-settings/load', route => route.fulfill({ json: {} }));
  await page.route('**/auth/login', route => route.fulfill({ json: { accessToken: 'test-admin-token' } }));
  await page.route('**/auth/validate', route => route.fulfill({ body: 'Token is valid' }));
  await page.route('**/admin/order/all', route => route.fulfill({ json: [
    { id: 1, orderNumber: 'ORDER-1', orderDate: '2026-01-15', status: 'PENDING' },
  ] }));
  await page.route('**/admin/invoice/all', route => route.fulfill({ json: [] }));
  await page.route('**/product/search?*', route => route.fulfill({ json: { totalElements: 3 } }));
  await page.goto('http://127.0.0.1:4301/signin');
  await page.getByLabel('Username').fill('operator');
  await page.locator('#password').fill('sample');
  await page.getByRole('button', { name: /^Sign in/ }).click();
  await expect(page.getByText('ORDER-1')).toBeVisible();
  const dashboard = page.locator('.admin-page-shell');
  const footer = dashboard.locator('.dash-footer');
  const dashboardBottom = await dashboard.evaluate(element => element.getBoundingClientRect().bottom);
  const footerBottom = await footer.evaluate(element => element.getBoundingClientRect().bottom);
  expect(dashboardBottom - footerBottom).toBeLessThanOrEqual(36);

  const surfaces = ['.dashboard-stat', '.quick-link', '.recent-order', '.calendar-today'];
  const backgroundColors = () => Promise.all(surfaces.map(selector =>
    page.locator(selector).first().evaluate(element => getComputedStyle(element).backgroundColor),
  ));
  const lightColors = await backgroundColors();
  await page.getByRole('button', { name: 'Switch to dark mode' }).click();
  const darkColors = await backgroundColors();
  for (const [index, lightColor] of lightColors.entries()) {
    expect(darkColors[index], surfaces[index]).not.toBe(lightColor);
  }
  await page.getByRole('button', { name: 'Switch to light mode' }).click();
  expect(await backgroundColors()).toEqual(lightColors);
});

test('storefront signup uses Persian RTL and shows validation in the selected language', async ({ page }) => {
  await page.goto('http://127.0.0.1:4300/signup');
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  const form = page.locator('form');
  await form.locator('button[type=submit]').click();
  await expect(form.getByRole('alert')).toContainText('شماره تلفن الزامی است');
  await page.getByRole('link', { name: 'اینجا وارد شوید' }).click();
  await expect(page.locator('input[formControlName=identifier]')).toBeVisible();
});

test('storefront signup only starts the session after verifying the SMS code', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('language', 'en'));
  await page.route('**/auth/store/signup', route => {
    expect(route.request().postDataJSON()).toEqual({ phoneNumber: '09123456789', password: 'sample-password' });
    return route.fulfill({ status: 202, json: { verificationId: 'pending-signup' } });
  });
  await page.route('**/auth/store/signup/verify', route => {
    const body = route.request().postDataJSON();
    expect(body.verificationId).toBe('pending-signup');
    if (body.code !== '123456') return route.fulfill({ status: 422 });
    return route.fulfill({ json: { accessToken: 'signup-token', user: { id: 33, phoneNumber: '09123456789' } } });
  });
  await page.route('**/profile/me', route => route.fulfill({ json: { username: '09123456789' } }));
  await page.route('**/order/me', route => route.fulfill({ json: [] }));
  await page.goto('http://127.0.0.1:4300/signup');
  await expect(page.locator('[formControlName=address]')).toHaveCount(0);
  await page.locator('[formControlName=phoneNumber]').fill('09123456789');
  await page.getByLabel('Password', { exact: true }).fill('sample-password');
  await page.locator('[formControlName=confirmPassword]').fill('sample-password');
  await page.getByRole('button', { name: /Send verification code/ }).click();
  await expect(page.getByRole('status')).toContainText('09123456789');
  expect(await page.evaluate(() => localStorage.getItem('authToken'))).toBeNull();
  const code = page.getByLabel('Six-digit code');
  await code.fill('000000');
  await page.getByRole('button', { name: /Verify phone number/ }).click();
  await expect(page.getByRole('alert')).toContainText('The code is incorrect');
  await code.fill('۱۲۳۴۵۶');
  await page.getByRole('button', { name: /Verify phone number/ }).click();
  await expect(page).toHaveURL(/\/profile$/);
  expect(await page.evaluate(() => localStorage.getItem('authToken'))).toBe('signup-token');
});

test('a customer signs in, refreshes the session, saves contact details and signs out', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('language', 'en'));
  await page.route('**/auth/store/login', route => route.fulfill({ json: { accessToken: 'test-customer-token', user: { id: 21, username: 'customer' } } }));
  let refreshes = 0;
  let signedOut = false;
  await page.route('**/auth/store/refresh', route => {
    refreshes++;
    return route.fulfill({ json: { accessToken: 'refreshed-customer' } });
  });
  await page.route('**/auth/store/logout', route => {
    expect(route.request().headers().authorization).toBe('Bearer refreshed-customer');
    signedOut = true;
    return route.fulfill({ status: 204 });
  });
  await page.route('**/profile/me', route => {
    if (route.request().headers().authorization === 'Bearer test-customer-token') return route.fulfill({ status: 401 });
    return route.fulfill({ json: {
      username: 'customer', phoneNumber: '01234', email: null,
      address: route.request().method() === 'PUT' ? route.request().postDataJSON().address : '',
    } });
  });
  await page.route('**/order/me', route => route.fulfill({ json: [
    { id: 1, orderNumber: 'ORDER-1', orderDate: '2026-01-15', totalPrice: '19.90', status: 'DELIVERED' },
  ] }));
  await page.goto('http://127.0.0.1:4300/signin');
  await page.getByLabel('Phone number, email, or username').fill('customer');
  await page.getByLabel('Password', { exact: true }).fill('sample');
  await page.locator('button[type=submit]').click();
  await expect(page.getByText('ORDER-1')).toBeVisible();
  await expect(page.getByText('19.9 IRR', { exact: true })).toBeVisible();
  await page.getByLabel('Address').fill('Updated address');
  await page.getByRole('button', { name: 'Save changes', exact: true }).click();
  await expect(page.getByRole('status')).toContainText('updated successfully');
  expect(refreshes).toBe(1);
  await page.getByRole('button', { name: 'Logout', exact: true }).click();
  await expect(page).toHaveURL(/\/login$/);
  expect(signedOut).toBe(true);
  await page.goto('http://127.0.0.1:4300/profile');
  await expect(page).toHaveURL(/\/login\?returnUrl=%2Fprofile$/);
});

test('storefront sign-in from the cart restores the filtered catalog and reopens the cart', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('language', 'en'));
  await page.route('**/store-settings/load', route => route.fulfill({ json: {} }));
  await page.route('**/category/all', route => route.fulfill({ json: [] }));
  await page.route('**/subcategory/all', route => route.fulfill({ json: [] }));
  await page.route('**/brand/all', route => route.fulfill({ json: [] }));
  await page.route('**/product/card?*', route => route.fulfill({ json: { content: [], totalPages: 0 } }));
  await page.route('**/auth/store/login', route => route.fulfill({ json: { accessToken: 'test-customer-token' } }));
  await page.route('**/cart/me', route => route.fulfill({ json: { items: [] } }));

  const catalog = 'http://127.0.0.1:4300/products?q=food&sort=new#pet-catalog-title';
  await page.goto(catalog);
  await page.getByRole('button', { name: 'Shopping cart', exact: true }).first().click();
  await page.locator('.pet-cart a.pet-action').click();
  await expect(page).toHaveURL(/\/login\?returnUrl=/);
  await page.reload();
  await page.locator('input[formControlName=identifier]').fill('customer');
  await page.locator('input[formControlName=password]').fill('sample');
  await page.locator('button[type=submit]').click();

  await expect(page).toHaveURL(catalog);
  await expect(page.locator('.pet-cart')).toHaveAttribute('open', '');
});

test('an admin signs in and refreshes the session, manages a unit and signs out', async ({ page }) => {
  const rows: { id: number; name: string; shortName: string }[] = [];
  await page.route('**/store-settings/load', route => route.fulfill({ json: {} }));
  await page.route('**/auth/login', route => route.fulfill({ json: { accessToken: 'test-admin-token' } }));
  let refreshes = 0;
  let signedOut = false;
  await page.route('**/auth/validate', route => route.fulfill({
    status: route.request().headers().authorization === 'Bearer refreshed-admin' ? 204 : 401,
  }));
  await page.route('**/auth/refresh', route => {
    refreshes++;
    return route.fulfill({ json: { accessToken: 'refreshed-admin' } });
  });
  await page.route('**/auth/logout', route => {
    expect(route.request().headers().authorization).toBe('Bearer refreshed-admin');
    signedOut = true;
    return route.fulfill({ status: 204 });
  });
  await page.route('**/unit/all', route => route.fulfill({ json: rows }));
  await page.route('**/admin/unit/save', route => {
    rows.push({ id: 1, ...route.request().postDataJSON() });
    return route.fulfill({ json: rows[0] });
  });
  await page.route('**/admin/unit/update', route => {
    rows[0] = route.request().postDataJSON();
    return route.fulfill({ json: rows[0] });
  });
  await page.route('**/admin/unit/1', route => { rows.pop(); return route.fulfill({ status: 204 }); });
  await page.goto('http://127.0.0.1:4301/signin');
  await page.getByLabel('Username').fill('operator');
  await page.getByLabel('Password', { exact: false }).first().fill('sample');
  await page.getByRole('button', { name: /^Sign in/ }).click();
  await expect(page.getByRole('heading', { name: 'Welcome back.' })).toBeVisible();
  const openNavigation = page.getByRole('button', { name: 'Open navigation' });
  if (await openNavigation.isVisible()) await openNavigation.click();
  await page.getByRole('button', { name: 'Catalog' }).click();
  await page.getByRole('link', { name: 'Units', exact: true }).click();
  await page.getByRole('button', { name: 'Add new' }).click();
  await page.getByLabel('Unit Name').fill('Meter');
  await page.getByLabel('Short Name').fill('m');
  await page.getByRole('button', { name: 'Create' }).click();
  await expect(page.getByRole('cell', { name: 'Meter', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Edit', exact: true }).click();
  await page.getByLabel('Unit Name').fill('Meters');
  await page.getByRole('button', { name: 'Update' }).click();
  await expect(page.getByRole('cell', { name: 'Meters' })).toBeVisible();
  page.once('dialog', dialog => dialog.accept());
  await page.getByRole('button', { name: 'Delete' }).click();
  await expect(page.getByText('No units available. Add one.')).toBeVisible();
  expect(refreshes).toBe(1);
  const mobileMenu = page.getByRole('button', { name: 'Open navigation' });
  if (await mobileMenu.isVisible()) await mobileMenu.click();
  await page.getByRole('button', { name: 'Sign out', exact: true }).click();
  await expect(page).toHaveURL(/\/signin$/);
  expect(signedOut).toBe(true);
  await page.goto('http://127.0.0.1:4301/unit');
  await expect(page).toHaveURL(/\/signin$/);
});
