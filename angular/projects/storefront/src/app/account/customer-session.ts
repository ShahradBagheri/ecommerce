import { HttpInterceptorFn } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { CanActivateFn, PRIMARY_OUTLET, Router, UrlTree } from '@angular/router';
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

const accountPaths = ['login', 'signin', 'signup'];

function isAccountPage(url: UrlTree): boolean {
  const firstSegment = url.root.children[PRIMARY_OUTLET]?.segments[0]?.path;
  return firstSegment !== undefined && accountPaths.includes(firstSegment);
}

export function customerReturnUrl(router: Router, returnUrl: string | null): UrlTree | null {
  if (!returnUrl?.startsWith('/') || /^\/[\\/]/.test(returnUrl)) return null;
  const url = router.parseUrl(returnUrl);
  return isAccountPage(url) ? null : url;
}

export const customerGuard: CanActivateFn = (_route, state) => {
  const router = inject(Router);
  return inject(CustomerSession).available().pipe(map(valid => valid || router.createUrlTree(['/login'], {
    queryParams: { returnUrl: state.url },
  })));
};

export const guestGuard: CanActivateFn = route => {
  const router = inject(Router);
  return inject(CustomerSession).available().pipe(map(valid => !valid || (
    customerReturnUrl(router, route.queryParamMap.get('returnUrl')) ?? router.createUrlTree(['/profile'])
  )));
};

export const customerInterceptor: HttpInterceptorFn = (req, next) => {
  const base = inject(API_BASE);
  const protectedRoots = ['/profile/', '/cart/', '/order/'];
  if (!protectedRoots.some(path => req.url.startsWith(base + path))) return next(req);

  const router = inject(Router);
  return inject(CustomerSession).send(req, next, () => {
    const returnUrl = router.url;
    if (!isAccountPage(router.parseUrl(returnUrl))) {
      void router.navigate(['/login'], { queryParams: { returnUrl }, replaceUrl: true });
    }
  });
};
