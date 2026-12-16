import { Routes } from '@angular/router';
import { customerGuard, guestGuard } from './account/customer-session';

const accountForm = () => import('./account/account-form').then(m => m.AccountForm);

export const routes: Routes = [
  { path: 'login', canActivate: [guestGuard], loadComponent: accountForm },
  { path: 'signin', pathMatch: 'full', redirectTo: 'login' },
  { path: 'signup', canActivate: [guestGuard], data: { signup: true }, loadComponent: accountForm },
  { path: 'profile', canActivate: [customerGuard], loadComponent: () => import('./account/profile').then(m => m.Profile) },
  { path: 'checkout', title: 'Checkout', loadComponent: () => import('./checkout/checkout').then(m => m.Checkout) },
  { path: '', pathMatch: 'full', redirectTo: 'login' },
  { path: '**', redirectTo: 'login' },
];
