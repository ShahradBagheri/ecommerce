import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { RouterTestingHarness } from '@angular/router/testing';
import { provideRouter, Router } from '@angular/router';
import { beforeEach, afterEach, it, expect } from 'vitest';
import { firstValueFrom } from 'rxjs';
import { API_BASE, resolveApiBase } from '@shared/api-base';
import { routes } from '../routes';
import { AccountForm } from './account-form';
import { CustomerSession, customerInterceptor } from './customer-session';
import { ProfileService } from './profile-service';
import { Checkout } from '../checkout/checkout';

const base = 'http://api.test';
let http: HttpTestingController;
beforeEach(() => {
  localStorage.clear();
  document.documentElement.lang = 'en';
  TestBed.configureTestingModule({ providers: [
    { provide: API_BASE, useValue: base }, provideRouter(routes),
    provideHttpClient(withInterceptors([customerInterceptor])), provideHttpClientTesting(),
  ] });
  http = TestBed.inject(HttpTestingController);
});
afterEach(() => http.verify());

it('resolves explicit, loopback and LAN API addresses', () => {
  expect(resolveApiBase('https://api.test/v1/', 'shop.test')).toBe('https://api.test/v1');
  expect(resolveApiBase('', '127.0.0.1')).toBe('http://localhost:8080');
  expect(resolveApiBase('', '192.168.1.23')).toBe('http://192.168.1.23:8080');
});

it('preserves the profile destination when redirecting to sign-in', async () => {
  const harness = await RouterTestingHarness.create('/profile');
  expect(TestBed.inject(Router).url).toBe('/login?returnUrl=%2Fprofile');
  expect(harness.routeNativeElement?.querySelector('h1')?.textContent).toBe('Welcome back');
});

it('rejects short passwords and mismatched signup confirmation before contacting the API', async () => {
  const harness = await RouterTestingHarness.create();
  const page = await harness.navigateByUrl('/signup', AccountForm);
  page.form.patchValue({ phoneNumber: '12345', password: 'abc' });
  await page.submit();
  expect(page.error()).toBe(page.words.auth.passwordTooShort);
  page.form.patchValue({ password: 'abcdef' });
  await page.submit();
  expect(page.error()).toBe(page.words.auth.passwordsDoNotMatch);
  http.expectNone(base + '/auth/store/signup');
});

it('explains storefront sign-in on a 401 without exposing the API error', async () => {
  const harness = await RouterTestingHarness.create();
  const page = await harness.navigateByUrl('/login', AccountForm);
  page.form.patchValue({ identifier: 'sample-user', password: 'x' });
  const result = page.submit();
  http.expectOne(base + '/auth/store/login').flush(
    { message: 'Authentication required or invalid' }, { status: 401, statusText: 'Unauthorized' },
  );
  await result;
  harness.detectChanges();
  expect(harness.routeNativeElement?.querySelector('[role=alert]')?.textContent).toBe(page.words.auth.loginRejected);
  expect(page.busy()).toBe(false);
  expect(TestBed.inject(CustomerSession).token()).toBeNull();
});

it('uses the cookie-enabled customer login endpoint and preserves the stored user shape', async () => {
  const credentials = { identifier: 'customer', password: 'sample', userAgent: 'test' };
  const result = firstValueFrom(TestBed.inject(CustomerSession).login(credentials));
  const request = http.expectOne(base + '/auth/store/login');
  expect(request.request.body).toEqual(credentials);
  expect(request.request.withCredentials).toBe(true);
  request.flush({ accessToken: 'issued', user: { id: 42, phoneNumber: '123' } });
  await result;
  expect(JSON.parse(localStorage.getItem('authUser') ?? 'null')).toEqual({ id: '42', name: '123', phoneNumber: '123' });
});

it('loads profile and order history with the customer bearer', async () => {
  localStorage.setItem('authToken', 'issued');
  const result = firstValueFrom(TestBed.inject(ProfileService).load());
  const profile = http.expectOne(base + '/profile/me');
  expect(profile.request.headers.get('Authorization')).toBe('Bearer issued');
  profile.flush({ id: 1, username: 'customer' });
  http.expectOne(base + '/order/me').flush([]);
  expect((await result).orders).toEqual([]);
});

it('resumes checkout after sign-in and checks stock only with a valid checkout form', async () => {
  const harness = await RouterTestingHarness.create();
  const login = await harness.navigateByUrl('/checkout', AccountForm);
  login.form.patchValue({ identifier: 'customer', password: 'sample' });
  const signedIn = login.submit();
  http.expectOne(base + '/auth/store/login').flush({ accessToken: 'issued' });
  await signedIn;
  expect(TestBed.inject(Router).url).toBe('/checkout');
  const checkout = harness.routeDebugElement?.componentInstance as Checkout;
  const cart = { userId: 1, items: [{ id: 1, productName: 'Pet food', quantity: 2, pricePerUnit: 5 }] };
  http.expectOne(base + '/delivery/availability').flush({ timezone: 'Asia/Tehran', dates: [{ date: '2099-01-01', slots: [{ start: '09:00:00', end: '10:00:00', expiresAt: '2099-01-01T05:30:00Z' }] }] });
  http.expectOne(base + '/profile/me').flush({ username: 'customer', email: 'customer@example.com', address: 'Main Street' });
  http.expectOne(base + '/cart/me/checkout-quote').flush({ cart, totals: { subtotal: 10, shippingAmount: 5, taxPercentage: 7.5, taxAmount: 0.75, totalPrice: 15.75 } });
  expect(checkout.form.controls.address.value).toBe('Main Street');
  harness.detectChanges();
  expect(harness.routeNativeElement?.querySelectorAll('input')).toHaveLength(6);
  expect(harness.routeNativeElement?.querySelector<HTMLInputElement>('input[type=checkbox]')?.checked).toBe(false);
  expect(harness.routeNativeElement?.querySelector('a[href="/privacy-policy"]')).not.toBeNull();
  expect(harness.routeNativeElement?.textContent).toContain('Pet food');
  expect(harness.routeNativeElement?.textContent).toContain('10 IRR');
  expect(harness.routeNativeElement?.textContent).toContain('15.75 IRR');
  expect(harness.routeNativeElement?.textContent).toContain('0.75 IRR');
  checkout.form.controls.email.setValue('bad');
  checkout.submit();
  http.expectNone(base + '/cart/me/checkout');
  checkout.form.patchValue({ email: 'customer@example.com', city: 'City', zip: '12345' });
  checkout.submit();
  http.expectNone(base + '/cart/me/checkout');
  checkout.form.controls.privacyPolicyAccepted.setValue(true);
  checkout.submit();
  http.expectNone(base + '/cart/me/checkout');
  checkout.location.set({ latitude: 35.689, longitude: 51.389 });
  checkout.chooseDate('2099-01-01');
  checkout.slotKey.set('09:00:00/10:00:00');
  checkout.submit();
  const request = http.expectOne(base + '/cart/me/checkout');
  expect(request.request.method).toBe('POST');
  expect(request.request.body.simulatedPaymentTotal).toBe(15.75);
  expect(request.request.body.address).toBe('Main Street');
  expect(request.request.body.privacyPolicyAccepted).toBe(true);
  expect(request.request.body.deliveryLatitude).toBe(35.689);
  expect(request.request.body.deliveryDate).toBe('2099-01-01');
  expect(request.request.body.deliveryStart).toBe('09:00:00');
  const order = { id: 1, orderNumber: 'ORD-1', status: 'PENDING', paymentStatus: 'AWAITING_PAYMENT',
    paymentExpiresAt: new Date(Date.now() + 900000).toISOString(), simulatedPaymentTotal: 15.75, totalPrice: 15.75 };
  request.flush(order);
  harness.detectChanges();
  expect(harness.routeNativeElement?.textContent).toContain('Awaiting test payment');
  harness.routeNativeElement?.querySelector<HTMLButtonElement>('app-beta-payment button')?.click();
  http.expectOne(base + '/order/me/1/beta-payment/APPROVE').flush({
    ...order, status: 'CONFIRMED', paymentStatus: 'PAID', paymentExpiresAt: null,
  });
  await Promise.resolve();
  harness.detectChanges();
  expect(harness.routeNativeElement?.textContent).toContain('Order placed successfully');
  expect(harness.routeNativeElement?.textContent).toContain('Test payment approved');
});

it('refreshes a customer session and retries profile and orders with the new token', async () => {
  localStorage.setItem('authToken', 'expired');
  const result = firstValueFrom(TestBed.inject(ProfileService).load());
  for (const path of ['/profile/me', '/order/me']) {
    http.expectOne(base + path).flush(null, { status: 401, statusText: 'Unauthorized' });
  }
  const refresh = http.expectOne(base + '/auth/store/refresh');
  expect(refresh.request.withCredentials).toBe(true);
  refresh.flush({ accessToken: 'renewed' });
  const profile = http.expectOne(base + '/profile/me');
  const orders = http.expectOne(base + '/order/me');
  expect(profile.request.headers.get('Authorization')).toBe('Bearer renewed');
  expect(orders.request.headers.get('Authorization')).toBe('Bearer renewed');
  profile.flush({ id: 21, username: 'customer' });
  orders.flush([]);
  expect((await result).profile.username).toBe('customer');
});

it('clears customer data after server sign-out and allows retry after a network failure', async () => {
  localStorage.setItem('authToken', 'issued');
  localStorage.setItem('authUser', '{"id":"21"}');
  const session = TestBed.inject(CustomerSession);
  const failed = firstValueFrom(session.signOut());
  const failure = expect(failed).rejects.toMatchObject({ status: 503 });
  http.expectOne(base + '/auth/store/logout').flush(null, { status: 503, statusText: 'Unavailable' });
  await failure;
  expect(session.token()).toBe('issued');

  const result = firstValueFrom(session.signOut());
  const logout = http.expectOne(base + '/auth/store/logout');
  expect(logout.request.withCredentials).toBe(true);
  expect(logout.request.headers.get('Authorization')).toBe('Bearer issued');
  logout.flush(null, { status: 204, statusText: 'No Content' });
  await result;
  expect(localStorage.getItem('authToken')).toBeNull();
  expect(localStorage.getItem('authUser')).toBeNull();
});
