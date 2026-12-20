import { HttpInterceptorFn } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { map } from 'rxjs';
import { API_BASE } from '@shared/api-base';
import { BrowserSession } from '@shared/browser-session';
import { AuthResponse, LoginRequest, SignupRequest, SignupVerificationRequest, User } from '../api-models';

@Injectable({ providedIn: 'root' })
export class CustomerSession extends BrowserSession<AuthResponse> {
  constructor() { super('/auth/store', 'authToken'); }

  login(request: LoginRequest) {
    return this.signIn('/login', request, response => this.storeCustomer(response, request.identifier));
  }

  signup(request: SignupRequest) {
    return this.http.post<{ verificationId: string }>(this.base + '/auth/store/signup', request);
  }

  verifySignup(request: SignupVerificationRequest, phoneNumber: string) {
    return this.signIn('/signup/verify', request, response => this.storeCustomer(response, phoneNumber));
  }

  available() { return this.checkExpiry(); }

  protected override onTokenCleared(): void {
    localStorage.removeItem('authUser');
  }

  private storeCustomer(response: AuthResponse, identifier: string): void {
    const customer: User = { id: String(response.user?.id ?? identifier), email: response.user?.email,
      name: response.user?.phoneNumber || response.user?.username || identifier, phoneNumber: response.user?.phoneNumber };
    localStorage.setItem('authUser', JSON.stringify(customer));
  }
}

export const customerGuard: CanActivateFn = () => {
  const router = inject(Router);
  return inject(CustomerSession).available().pipe(map(valid => valid || router.createUrlTree(['/login'])));
};

export const guestGuard: CanActivateFn = () => {
  const router = inject(Router);
  return inject(CustomerSession).available().pipe(map(valid => !valid || router.createUrlTree(['/profile'])));
};

export const customerInterceptor: HttpInterceptorFn = (req, next) => {
  const base = inject(API_BASE);
  const protectedRoots = ['/profile/', '/cart/', '/order/'];
  if (!protectedRoots.some(path => req.url.startsWith(base + path))) return next(req);

  const router = inject(Router);
  return inject(CustomerSession).send(req, next, () => {
    if (!['/login', '/signin', '/signup'].includes(router.url)) {
      void router.navigateByUrl('/login', { replaceUrl: true });
    }
  });
};
