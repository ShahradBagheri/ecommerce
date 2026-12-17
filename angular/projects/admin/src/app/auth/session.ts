import { HttpInterceptorFn } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { Observable, catchError, map, of } from 'rxjs';
import { API_BASE } from '@shared/api-base';
import { AccessResponse, BrowserSession } from '@shared/browser-session';

@Injectable({ providedIn: 'root' })
export class AdminSession extends BrowserSession<AccessResponse> {
  constructor() { super('/auth', 'adminAuthToken'); }

  login(username: string, password: string): Observable<void> {
    let deviceId = localStorage.getItem('deviceId');
    if (!deviceId) {
      const bytes = crypto.getRandomValues(new Uint8Array(16));
      bytes[6] = (bytes[6] & 15) | 64;
      bytes[8] = (bytes[8] & 63) | 128;
      const hex = Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
      deviceId = [hex.slice(0, 8), hex.slice(8, 12), hex.slice(12, 16), hex.slice(16, 20), hex.slice(20)].join('-');
      localStorage.setItem('deviceId', deviceId);
    }
    return this.signIn('/login', { username, password, deviceId, userAgent: navigator.userAgent }).pipe(map(() => undefined));
  }

  validate(): Observable<boolean> {
    if (!this.token() || this.signingOut()) return of(false);
    return this.http.get(this.base + '/auth/validate', { responseType: 'text' })
      .pipe(map(() => true), catchError(() => of(false)));
  }
}

export const adminGuard: CanActivateFn = () => {
  const router = inject(Router);
  return inject(AdminSession).validate().pipe(map(valid => valid || router.createUrlTree(['/signin'])));
};

export const adminInterceptor: HttpInterceptorFn = (req, next) => {
  const base = inject(API_BASE);
  const validation = req.url === base + '/auth/validate';
  if (!req.url.startsWith(base + '/') || (req.url.startsWith(base + '/auth/') && !validation)) return next(req);

  const router = inject(Router);
  return inject(AdminSession).send(req, next, () => {
    if (!validation) void router.navigateByUrl('/signin', { replaceUrl: true });
  });
};
