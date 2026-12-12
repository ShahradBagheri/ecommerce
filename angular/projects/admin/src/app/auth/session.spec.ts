import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { firstValueFrom } from 'rxjs';
import { beforeEach, afterEach, expect, it } from 'vitest';
import { API_BASE } from '@shared/api-base';
import { adminInterceptor, AdminSession } from './session';
import { routes } from '../routes';
import { UnitService } from '../units/unit-service';

const base = 'http://api.test';
let http: HttpTestingController;

beforeEach(() => {
  localStorage.clear();
  TestBed.configureTestingModule({ providers: [
    { provide: API_BASE, useValue: base }, provideRouter(routes),
    provideHttpClient(withInterceptors([adminInterceptor])), provideHttpClientTesting(),
  ] });
  http = TestBed.inject(HttpTestingController);
});
afterEach(() => http.verify());

it('redirects a signed-out unit deep link to sign-in', async () => {
  const harness = await RouterTestingHarness.create('/unit');
  expect(TestBed.inject(Router).url).toBe('/signin');
  expect(harness.routeNativeElement?.querySelector('h1')?.textContent).toBe('Sign In');
  http.expectOne(base + '/store-settings/load').flush({});
});

it('posts the admin device and credentials and saves the access token', async () => {
  const result = firstValueFrom(TestBed.inject(AdminSession).login('operator', 'sample'));
  const login = http.expectOne(base + '/auth/login');
  expect(login.request.withCredentials).toBe(true);
  expect(login.request.body).toEqual({ username: 'operator', password: 'sample', userAgent: navigator.userAgent, deviceId: localStorage.getItem('deviceId') });
  login.flush({ accessToken: 'issued' });
  await result;
  expect(localStorage.getItem('authToken')).toBe('issued');
});

it('shares a refresh across concurrent denied requests and retries each once', async () => {
  localStorage.setItem('authToken', 'old');
  const units = TestBed.inject(UnitService);
  const fields = { name: 'Meter', shortName: 'm' };
  const writes = Promise.all([firstValueFrom(units.save(fields, null)), firstValueFrom(units.save(fields, 3))]);
  const create = http.expectOne(base + '/admin/unit/save');
  const update = http.expectOne(base + '/admin/unit/update');
  expect(create.request.method).toBe('POST');
  expect(update.request.body).toEqual({ id: 3, ...fields });
  create.flush(null, { status: 401, statusText: 'Unauthorized' });
  update.flush(null, { status: 403, statusText: 'Forbidden' });
  http.expectOne(base + '/auth/refresh').flush({ accessToken: 'new' });
  for (const retry of http.match(r => r.url.includes('/admin/unit/'))) {
    expect(retry.request.headers.get('Authorization')).toBe('Bearer new');
    retry.flush({ ...fields, id: 3 });
  }
  await writes;
});

it('keeps bearer credentials scoped to the backend', async () => {
  localStorage.setItem('authToken', 'stored');
  const url = 'https://other.test/logo.svg';
  const result = firstValueFrom(TestBed.inject(HttpClient).get(url));
  const req = http.expectOne(url);
  expect(req.request.headers.has('Authorization')).toBe(false);
  expect(req.request.withCredentials).toBe(false);
  req.flush({});
  await result;
});
