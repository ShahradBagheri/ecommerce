import { expect, test } from '@playwright/test';

const dates = {
  timezone: 'Asia/Tehran',
  dates: [{ date: '2099-01-03', slots: [{ start: '09:00:00', end: '10:00:00', expiresAt: '2099-01-03T05:30:00Z' }] }],
};
const pixel = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZsAAAAASUVORK5CYII=', 'base64');

test('admin configures a recurring day and a closed-date override', async ({ page }) => {
  await page.addInitScript(() => { localStorage.setItem('adminAuthToken', 'admin-test'); localStorage.setItem('adminLanguage', 'en'); });
  await page.route('**/auth/validate', route => route.fulfill({ body: 'OK' }));
  await page.route('**/store-settings/load', route => route.fulfill({ json: {} }));
  const weekly = ['MONDAY','TUESDAY','WEDNESDAY','THURSDAY','FRIDAY','SATURDAY','SUNDAY'].map(weekday => ({ weekday, enabled: false, slots: [] }));
  await page.route('**/admin/delivery-schedule/load', route => route.fulfill({ json: { timezone: 'Asia/Tehran', bookingDays: 30, schedule: { weekly, overrides: [] } } }));
  await page.route('**/admin/delivery-schedule/update', route => route.fulfill({ json: { timezone: 'Asia/Tehran', bookingDays: 30, schedule: route.request().postDataJSON() } }));
  await page.goto('http://127.0.0.1:4301/delivery-schedule');
  const saturday = page.locator('.day-card').filter({ has: page.getByRole('heading', { name: 'Saturday', exact: true }) });
  await saturday.getByLabel('Delivery enabled').check();
  await expect(page.getByRole('button', { name: 'Save changes' })).toBeDisabled();
  await saturday.getByRole('button', { name: 'Add time slot' }).click();
  await saturday.getByRole('button', { name: 'Add time slot' }).click();
  await saturday.getByLabel('Start time').nth(1).fill('09:30');
  await expect(page.getByRole('button', { name: 'Save changes' })).toBeDisabled();
  await saturday.getByLabel('Start time').nth(1).fill('10:00');
  await page.locator('input[name=newDate]').fill('2099-01-03');
  await page.getByRole('button', { name: 'Add date override' }).click();
  const sent = page.waitForRequest(request => request.url().endsWith('/admin/delivery-schedule/update'));
  await page.getByRole('button', { name: 'Save changes' }).click();
  const schedule = (await sent).postDataJSON();
  expect(schedule.weekly.find((day: { weekday: string }) => day.weekday === 'SATURDAY')).toEqual({ weekday: 'SATURDAY', enabled: true, slots: [{ start: '09:00', end: '10:00' }, { start: '10:00', end: '11:00' }] });
  expect(schedule.overrides).toEqual([{ date: '2099-01-03', enabled: false, slots: [] }]);
  await expect(page.getByRole('status')).toContainText('Settings saved.');
});

test('checkout requires a movable map marker and available delivery slot', async ({ page }) => {
  await page.addInitScript(() => { localStorage.setItem('authToken', 'customer-test'); localStorage.setItem('language', 'en'); });
  await page.route('https://tile.openstreetmap.org/**', route => route.fulfill({ contentType: 'image/png', body: pixel }));
  await page.route('**/profile/me', route => route.fulfill({ json: { username: 'Customer', email: 'customer@example.com', address: 'Street' } }));
  await page.route('**/delivery/availability', route => route.fulfill({ json: dates }));
  await page.route('**/cart/me/checkout-quote', route => route.fulfill({ json: {
    cart: { userId: 1, items: [{ id: 1, productName: 'Pet food', quantity: 2, pricePerUnit: 5 }] },
    totals: { subtotal: 10, shippingAmount: 0, taxPercentage: 0, taxAmount: 0, totalPrice: 10 },
  } }));
  const order = { id: 1, orderNumber: 'ORD-1', totalPrice: 10, simulatedPaymentTotal: 10, status: 'PENDING',
    paymentStatus: 'AWAITING_PAYMENT', paymentExpiresAt: new Date(Date.now() + 900000).toISOString() };
  let checkouts = 0;
  await page.route('**/cart/me/checkout', route => {
    checkouts++;
    return route.fulfill({ json: order });
  });
  await page.route('**/order/me/1/beta-payment/DECLINE', route => route.fulfill({ json: { ...order, paymentStatus: 'FAILED' } }));
  await page.route('**/order/me/1/beta-payment/RETRY', route => route.fulfill({ json: order }));
  await page.route('**/order/me/1/beta-payment/APPROVE', route => route.fulfill({ json: {
    ...order, status: 'CONFIRMED', paymentStatus: 'PAID', paymentExpiresAt: null,
  } }));
  await page.goto('http://127.0.0.1:4300/checkout');
  await page.locator('input[name=city]').fill('Tehran');
  await page.locator('input[name=zip]').fill('12345');
  await page.locator('input[type=checkbox]').check();
  const submit = page.locator('button[type=submit]');
  await expect(submit).toBeDisabled();
  const hint = page.locator('#checkout-hint button');
  await expect(hint).toHaveText('Mark your delivery location');
  await hint.click();
  await expect(page.locator('#checkout-location')).toBeFocused();
  const map = page.locator('.map');
  await map.click({ position: { x: 140, y: 120 } });
  await expect(page.locator('.map-marker')).toBeVisible();
  const original = await page.locator('.map-coordinates').textContent();
  await map.click({ position: { x: 190, y: 150 } });
  await expect(page.locator('.map-coordinates')).not.toHaveText(original ?? '');
  const repositioned = await page.locator('.map-coordinates').textContent();
  const marker = await page.locator('.map-marker').boundingBox();
  if (!marker) throw new Error('Missing marker');
  await page.mouse.move(marker.x + marker.width / 2, marker.y + marker.height / 2);
  await page.mouse.down();
  await page.mouse.move(marker.x + marker.width / 2 + 25, marker.y + marker.height / 2 + 20, { steps: 4 });
  await page.mouse.up();
  await expect(page.locator('.map-coordinates')).not.toHaveText(repositioned ?? '');
  await expect(submit).toBeDisabled();
  await page.getByLabel('Delivery date').selectOption('2099-01-03');
  await expect(hint).toHaveText('Choose a time');
  await hint.click();
  await expect(page.locator('#checkout-time')).toBeFocused();
  await page.getByLabel('Delivery time').selectOption('09:00:00/10:00:00');
  await expect(submit).toBeEnabled();
  const sent = page.waitForRequest(request => request.url().endsWith('/cart/me/checkout'));
  await submit.click();
  await expect(page.getByText('Awaiting test payment')).toBeVisible();
  await page.getByText('Simulate decline').click();
  await expect(page.getByText('Test payment declined')).toBeVisible();
  await page.getByText('Retry payment').click();
  await page.getByText('Approve test payment').click();
  await expect(page.getByText('Test payment approved')).toBeVisible();
  await expect(page.getByText('Confirmed', { exact: false })).toBeVisible();
  expect(checkouts).toBe(1);
  const body = (await sent).postDataJSON();
  expect(body.simulatedPaymentTotal).toBe(10);
  expect(body.deliveryLatitude).toBeGreaterThan(35);
  expect(body.deliveryLongitude).toBeGreaterThan(51);
  expect(body.deliveryDate).toBe('2099-01-03');
  expect(body.deliveryStart).toBe('09:00:00');
  await expect(page.getByRole('heading', { name: 'Order placed successfully' })).toBeVisible();
});

test('staff can see customer contact and change order and invoice adjustments independently', async ({ page }) => {
  await page.addInitScript(() => { localStorage.setItem('adminAuthToken', 'admin-test'); localStorage.setItem('adminLanguage', 'en'); });
  await page.route('**/auth/validate', route => route.fulfill({ body: 'OK' }));
  await page.route('**/store-settings/load', route => route.fulfill({ json: {} }));
  await page.route('**/product-variant/all', route => route.fulfill({ json: [{ id: 8, name: 'Large', productName: 'Pet food' }] }));
  await page.route('https://tile.openstreetmap.org/**', route => route.fulfill({ contentType: 'image/png', body: pixel }));
  const delivery = {
    deliveryName:'Ava', deliveryEmail:'ava@example.test', deliveryAddress:'Main Street', deliveryCity:'Tehran',
    deliveryDate:'2099-01-03', deliveryStart:'09:00:00', deliveryEnd:'10:00:00',
    deliveryTimezone:'Asia/Tehran', deliveryLatitude:35.689, deliveryLongitude:51.389,
  };
  const adjustments = [
    { type:'DELIVERY_FEE', amount:4 }, { type:'TAX', amount:1 }, { type:'DISCOUNT', amount:-2 },
  ];
  const customer = { username: 'ava-shopper', phoneNumber: '09123456789' };
  const items = [{ productVariantId: 8, quantity: 1, unitPrice: '10.00' }];
  const manualOrder = { id: 3, orderNumber: 'ORD-3', userId: 1, orderDate: '2026-12-17T10:00:00',
    status: 'PENDING', subtotal: 10, totalPrice: 13, items, adjustments, customer };
  const invoice = { id:2, orderId:1, userId:1, invoiceDate:'2026-12-17T10:00:00', dueDate:'2026-12-31T10:00:00',
    status:'PENDING', items, adjustments, delivery, customer, adjustmentsRecorded: true };
  await page.route('**/admin/order/all', route => route.fulfill({ json: [{
    id:1, orderNumber:'ORD-1', userId:1, orderDate:'2026-12-17T10:00:00', status:'CONFIRMED',
    subtotal:10, totalPrice:13, simulatedPaymentTotal:13, paymentStatus:'PAID', items, adjustments, customer, ...delivery,
  }, manualOrder] }));
  await page.route('**/admin/invoice/all', route => route.fulfill({ json: [invoice] }));
  await page.route('**/admin/order/update?id=3', route => {
    manualOrder.adjustments = route.request().postDataJSON().adjustments;
    return route.fulfill({ json: manualOrder });
  });
  await page.route('**/admin/invoice/update?id=2', route => {
    invoice.adjustments = route.request().postDataJSON().adjustments;
    return route.fulfill({ json: invoice });
  });
  await page.goto('http://127.0.0.1:4301/order');
  await expect(page.getByText('Test payment approved').filter({visible:true})).toBeVisible();
  await expect(page.getByText(customer.username, { exact: true }).filter({ visible: true })).toHaveCount(2);
  await page.getByRole('button', { name:'View order', exact:true }).click();
  await expect(page.getByRole('heading', { name:'Delivery details' })).toBeVisible();
  await expect(page.getByText('Main Street', { exact:false })).toBeVisible();
  await expect(page.getByText('2099-01-03', { exact:false })).toBeVisible();
  await expect(page.locator('.map-coordinates')).toHaveText('35.689000, 51.389000');
  await expect(page.locator('.map-marker')).toBeVisible();
  await expect(page.getByRole('heading', { name:'Price breakdown' })).toBeVisible();
  await expect(page.getByText('Shipping fee', { exact:true })).toBeVisible();
  await expect(page.getByText('Tax', { exact:true })).toBeVisible();
  await expect(page.getByText('-2', { exact:true })).toBeVisible();
  await expect(page.getByText(customer.phoneNumber, { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Add adjustment' })).toHaveCount(0);

  await page.getByRole('button', { name: 'Back to orders', exact: true }).click();
  await page.getByRole('button', { name: 'Edit', exact: true }).click();
  const editor = page.locator('form.editor');
  await editor.getByRole('button', { name: /Remove Tax/ }).click();
  await editor.getByRole('button', { name: 'Add adjustment' }).click();
  await editor.getByRole('textbox', { name: 'Amount · 3' }).fill('3.25');
  const orderSave = page.waitForRequest(request => request.url().endsWith('/admin/order/update?id=3'));
  await editor.getByRole('button', { name: 'Save order' }).click();
  expect((await orderSave).postDataJSON().adjustments).toEqual([
    { type: 'DELIVERY_FEE', amount: '4' }, { type: 'DISCOUNT', amount: '-2' }, { type: 'DISCOUNT', amount: '-3.25' },
  ]);
  await expect(page.getByText('Order saved.')).toBeVisible();

  await page.goto('http://127.0.0.1:4301/invoice');
  await expect(page.getByText(customer.username, { exact: true }).filter({ visible: true })).toBeVisible();
  await expect(page.getByText(customer.phoneNumber, { exact: true }).filter({ visible: true })).toBeVisible();
  await page.getByRole('button', { name:'Edit', exact:true }).click();
  await expect(page.getByRole('heading', { name:'Invoice adjustments' })).toBeVisible();
  await expect(editor.getByRole('textbox', { name: 'Amount · 2' })).toHaveValue('1');
  await expect(page.getByText('ava@example.test')).toBeVisible();
  await expect(page.locator('.map-marker')).toBeVisible();
  await editor.getByRole('button', { name: /Remove Shipping fee/ }).click();
  await editor.getByRole('button', { name: 'Add adjustment' }).click();
  await editor.getByRole('combobox', { name: 'Adjustment type · 3' }).selectOption('TAX');
  await editor.getByRole('textbox', { name: 'Amount · 3' }).fill('2.04');
  const invoiceSave = page.waitForRequest(request => request.url().endsWith('/admin/invoice/update?id=2'));
  await editor.getByRole('button', { name: 'Save invoice' }).click();
  expect((await invoiceSave).postDataJSON().adjustments).toEqual([
    { type: 'TAX', amount: '1' }, { type: 'DISCOUNT', amount: '-2' }, { type: 'TAX', amount: '2.04' },
  ]);
  await expect(page.getByText('Invoice saved.')).toBeVisible();
  await page.getByRole('button', { name: 'Edit', exact: true }).click();
  await expect(editor.getByRole('textbox', { name: 'Amount · 3' })).toHaveValue('2.04');
});

test('customer resumes a failed payment from history and cancels the existing order', async ({ page }) => {
  await page.addInitScript(() => { localStorage.setItem('authToken', 'customer-test'); localStorage.setItem('language', 'en'); });
  const order = { id: 8, orderNumber: 'ORD-8', orderDate: '2026-12-18', status: 'PENDING', totalPrice: 42,
    simulatedPaymentTotal: 42, paymentStatus: 'FAILED', paymentExpiresAt: new Date(Date.now() + 300000).toISOString() };
  await page.route('**/profile/me', route => route.fulfill({ json: { username: 'Customer' } }));
  await page.route('**/order/me', route => route.fulfill({ json: [order] }));
  await page.route('**/order/me/8/beta-payment/RETRY', route => route.fulfill({ json: { ...order, paymentStatus: 'AWAITING_PAYMENT' } }));
  await page.route('**/order/me/8/beta-payment/CANCEL', route => route.fulfill({ json: {
    ...order, status: 'CANCELLED', paymentStatus: 'CANCELLED', paymentExpiresAt: null,
  } }));
  await page.goto('http://127.0.0.1:4300/profile');
  await page.getByRole('button', { name: 'Retry payment' }).click();
  await expect(page.getByText('Awaiting test payment')).toBeVisible();
  await page.getByRole('button', { name: 'Cancel order' }).click();
  await expect(page.getByText('Payment cancelled · Stock released')).toBeVisible();
  await expect(page.getByText('Approve test payment')).toHaveCount(0);
});

test('staff can inspect a failed payment but cannot advance fulfillment', async ({ page }) => {
  await page.addInitScript(() => { localStorage.setItem('adminAuthToken', 'admin-test'); localStorage.setItem('adminLanguage', 'en'); });
  await page.route('**/auth/validate', route => route.fulfill({ body: 'OK' }));
  await page.route('**/store-settings/load', route => route.fulfill({ json: {} }));
  await page.route('**/product-variant/all', route => route.fulfill({ json: [] }));
  await page.route('**/admin/order/all', route => route.fulfill({ json: [{
    id:8, orderNumber:'ORD-8', userId:1, orderDate:'2026-12-17T10:00:00', status:'PENDING',
    totalPrice:42, simulatedPaymentTotal:42, paymentStatus:'FAILED', items:[], paymentExpiresAt:new Date(Date.now()+300000).toISOString(),
  }] }));
  await page.goto('http://127.0.0.1:4301/order');
  await expect(page.getByText('Test payment failed').filter({ visible:true })).toBeVisible();
  await expect(page.getByRole('button', { name:'Advance status' })).toBeDisabled();
  await expect(page.getByRole('button', { name:'Cancel order' })).toBeEnabled();
});
