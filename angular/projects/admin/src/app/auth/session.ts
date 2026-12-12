import { HttpClient, HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { Observable, catchError, finalize, map, of, shareReplay, switchMap, tap, throwError } from 'rxjs';
import { API_BASE } from '@shared/api-base';

interface TokenResponse { accessToken: string }

@Injectable({ providedIn: 'root' })
export class AdminSession {
  private readonly http = inject(HttpClient);
  private readonly base = inject(API_BASE);
  private refreshing?: Observable<string>;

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
    return this.http.post<TokenResponse>(this.base + '/auth/login',
      { username, password, deviceId, userAgent: navigator.userAgent }, { withCredentials: true })
      .pipe(map(response => { this.store(response); }));
  }

  validate(): Observable<boolean> {
    if (!localStorage.getItem('authToken')) return of(false);
    return this.http.get(this.base + '/auth/validate', { responseType: 'text' })
      .pipe(map(() => true), catchError(() => of(false)));
  }

  refresh(): Observable<string> {
    return this.refreshing ??= this.http.post<TokenResponse>(this.base + '/auth/refresh', {}, { withCredentials: true }).pipe(
      map(response => this.store(response)),
      finalize(() => { this.refreshing = undefined; }),
      shareReplay({ bufferSize: 1, refCount: false }),
    );
  }

  clear(): void {
    localStorage.removeItem('authToken');
    localStorage.removeItem('deviceId');
  }

  private store(response: TokenResponse): string {
    if (!response?.accessToken) throw new Error('Missing access token');
    localStorage.setItem('authToken', response.accessToken);
    return response.accessToken;
  }
}

export const adminGuard: CanActivateFn = () => {
  const router = inject(Router);
  return inject(AdminSession).validate().pipe(map(valid => valid || router.createUrlTree(['/signin'])));
};

export const adminInterceptor: HttpInterceptorFn = (req, next) => {
  const base = inject(API_BASE);
  if (!req.url.startsWith(base + '/') || [base + '/auth/login', base + '/auth/refresh'].includes(req.url)) return next(req);
  const session = inject(AdminSession);
  const router = inject(Router);
  const token = localStorage.getItem('authToken');
  const authorized = (value: string) => req.clone({ withCredentials: true, setHeaders: { Authorization: 'Bearer ' + value } });
  return next(token ? authorized(token) : req.clone({ withCredentials: true })).pipe(
    catchError((error: unknown) => {
      if (!(error instanceof HttpErrorResponse) || ![401, 403].includes(error.status) || !token) return throwError(() => error);
      return session.refresh().pipe(
        tap({ error: () => { session.clear(); void router.navigateByUrl('/signin'); } }),
        switchMap(value => next(authorized(value))),
      );
    }),
  );
};
