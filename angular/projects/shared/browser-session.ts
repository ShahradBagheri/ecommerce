import { HttpClient, HttpErrorResponse, HttpHandlerFn, HttpRequest } from '@angular/common/http';
import { DestroyRef, inject, signal } from '@angular/core';
import { Observable, catchError, defer, finalize, map, of, shareReplay, switchMap, tap, throwError } from 'rxjs';
import { API_BASE } from './api-base';

export interface AccessResponse {
  accessToken: string;
}

export abstract class BrowserSession<T extends AccessResponse> {
  protected readonly http = inject(HttpClient);
  protected readonly base = inject(API_BASE);
  private readonly access = signal<string | null>(null);
  private readonly ending = signal(false);
  readonly token = this.access.asReadonly();
  readonly signingOut = this.ending.asReadonly();
  private revision = 0;
  private refreshRequest?: { revision: number; response: Observable<string> };

  protected constructor(private readonly authPath: string, private readonly tokenKey: string) {
    this.access.set(localStorage.getItem(tokenKey));
    const sync = (event: StorageEvent) => {
      if (event.storageArea === localStorage && (event.key === tokenKey || event.key === null)) {
        this.revision++;
        this.access.set(localStorage.getItem(tokenKey));
      }
    };
    window.addEventListener('storage', sync);
    inject(DestroyRef).onDestroy(() => window.removeEventListener('storage', sync));
  }

  protected signIn(path: string, credentials: object, accept?: (response: T) => void): Observable<T> {
    return defer(() => {
      const revision = ++this.revision;
      return this.http.post<T>(this.base + this.authPath + path, credentials, { withCredentials: true }).pipe(
        tap(response => {
          this.save(response, revision);
          accept?.(response);
        }),
      );
    });
  }

  signOut(): Observable<void> {
    return defer(() => {
      this.ending.set(true);
      this.revision++;
      const token = this.token();
      return this.http.post<void>(this.base + this.authPath + '/logout', {}, {
        withCredentials: true,
        headers: token ? { Authorization: 'Bearer ' + token } : undefined,
      }).pipe(
        tap(() => this.clear()),
        finalize(() => this.ending.set(false)),
      );
    });
  }

  send(request: HttpRequest<unknown>, next: HttpHandlerFn, onExpired: () => void) {
    const token = this.token();
    if (!token || this.signingOut()) return next(request);

    const revision = this.revision;
    const authorize = (access: string) => request.clone({ setHeaders: { Authorization: 'Bearer ' + access } });
    return next(authorize(token)).pipe(
      catchError((error: unknown) => {
        if (!isUnauthorized(error) || !this.isCurrent(revision)) return throwError(() => error);
        return this.refreshAfter(token, revision).pipe(
          switchMap(access => next(authorize(access)).pipe(
            tap({ error: retryError => {
              if (isUnauthorized(retryError) && this.isCurrent(revision) && this.token() === access) this.clear();
            } }),
          )),
          tap({ error: () => { if (!this.token() && !this.signingOut()) onExpired(); } }),
        );
      }),
    );
  }

  protected checkExpiry(): Observable<boolean> {
    const token = this.token();
    if (!token || this.signingOut()) return of(false);
    const payload = token.split('.')[1];
    let expires: number | undefined;
    if (payload) {
      try {
        expires = JSON.parse(atob(payload.replace(/-/g, '+').replace(/_/g, '/'))).exp;
      } catch {
        return of(false);
      }
    }
    if (typeof expires !== 'number' || expires * 1000 > Date.now()) return of(true);
    return this.refreshAfter(token, this.revision).pipe(map(() => true), catchError(() => of(false)));
  }

  protected onTokenCleared(): void {}

  private refreshAfter(rejected: string, revision: number): Observable<string> {
    return defer(() => {
      const current = this.token();
      if (!current || !this.isCurrent(revision)) return throwError(() => new Error('Session changed'));
      if (current !== rejected) return of(current);
      if (this.refreshRequest?.revision === revision) return this.refreshRequest.response;
      const response = this.http.post<T>(this.base + this.authPath + '/refresh', {}, { withCredentials: true }).pipe(
        map(response => this.save(response, revision)),
        tap({ error: error => { if (isUnauthorized(error) && this.isCurrent(revision)) this.clear(); } }),
        finalize(() => { if (this.refreshRequest?.response === response) this.refreshRequest = undefined; }),
        shareReplay({ bufferSize: 1, refCount: false }),
      );
      this.refreshRequest = { revision, response };
      return response;
    });
  }

  private isCurrent(revision: number): boolean {
    return this.revision === revision && !this.signingOut();
  }

  private save(response: T, revision: number): string {
    if (!this.isCurrent(revision)) throw new Error('Session changed');
    if (!response?.accessToken) throw new Error('Missing access token');
    localStorage.setItem(this.tokenKey, response.accessToken);
    this.access.set(response.accessToken);
    return response.accessToken;
  }

  private clear(): void {
    this.revision++;
    localStorage.removeItem(this.tokenKey);
    this.access.set(null);
    this.onTokenCleared();
  }
}

function isUnauthorized(error: unknown): boolean {
  return error instanceof HttpErrorResponse && error.status === 401;
}
