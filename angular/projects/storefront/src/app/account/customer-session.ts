import { HttpClient, HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { catchError, tap, throwError } from 'rxjs';
import { API_BASE } from '@shared/api-base';
import { AuthResponse, LoginRequest, SignupRequest, User } from '../api-models';

@Injectable({ providedIn: 'root' })
export class CustomerSession {
  private readonly base = inject(API_BASE);
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private timer?: ReturnType<typeof setTimeout>;

  constructor() { this.scheduleExpiry(); }

  login(request: LoginRequest) {
    return this.http.post<AuthResponse>(this.base + '/auth/store/login', request, { withCredentials: true })
      .pipe(tap(response => this.accept(response, request.identifier)));
  }

  signup(request: SignupRequest) {
    return this.http.post<AuthResponse>(this.base + '/auth/store/signup', request, { withCredentials: true })
      .pipe(tap(response => this.accept(response, request.phoneNumber)));
  }

  expire(): void {
    clearTimeout(this.timer);
    localStorage.removeItem('authToken');
    localStorage.removeItem('authUser');
    if (!['/login', '/signin', '/signup'].includes(location.pathname)) void this.router.navigateByUrl('/login', { replaceUrl: true });
  }

  private accept(response: AuthResponse, identifier: string): void {
    if (!response.accessToken) throw new Error('Missing access token');
    const customer: User = { id: String(response.user?.id ?? identifier), email: response.user?.email,
      name: response.user?.phoneNumber || response.user?.username || identifier, phoneNumber: response.user?.phoneNumber };
    localStorage.setItem('authToken', response.accessToken);
    localStorage.setItem('authUser', JSON.stringify(customer));
    this.scheduleExpiry();
  }

  private scheduleExpiry(): void {
    clearTimeout(this.timer);
    const payload = localStorage.getItem('authToken')?.split('.')[1];
    if (!payload) return;
    try {
      const { exp } = JSON.parse(atob(payload.replace(/-/g, '+').replace(/_/g, '/'))) as { exp?: unknown };
      if (typeof exp === 'number') {
        const delay = exp * 1000 - Date.now();
        if (delay <= 0) this.expire();
        else this.timer = setTimeout(() => this.scheduleExpiry(), Math.min(delay, 2147483647));
      }
    } catch { /* The backend validates opaque or malformed tokens on protected requests. */ }
  }
}

export const customerGuard: CanActivateFn = () => !!localStorage.getItem('authToken') || inject(Router).createUrlTree(['/login']);
export const guestGuard: CanActivateFn = () => !localStorage.getItem('authToken') || inject(Router).createUrlTree(['/profile']);

export const customerInterceptor: HttpInterceptorFn = (req, next) => {
  const base = inject(API_BASE);
  const protectedRoots = ['/profile/', '/cart/', '/order/'];
  const token = localStorage.getItem('authToken');
  if (!token || !protectedRoots.some(path => req.url.startsWith(base + path))) return next(req);
  const session = inject(CustomerSession);
  return next(req.clone({ setHeaders: { Authorization: 'Bearer ' + token } })).pipe(
    catchError((err: unknown) => {
      if (err instanceof HttpErrorResponse && err.status === 401) session.expire();
      return throwError(() => err);
    }),
  );
};
