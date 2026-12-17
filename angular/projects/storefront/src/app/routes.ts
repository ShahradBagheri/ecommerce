import { Routes } from '@angular/router';
import { customerGuard, guestGuard } from './account/customer-session';

const accountForm = () => import('./account/account-form').then(m => m.AccountForm);
const store = () => import('./store/store').then(m => m.Store);

export const routes: Routes = [
  { path: 'login', canActivate: [guestGuard], loadComponent: accountForm },
  { path: 'signin', pathMatch: 'full', redirectTo: 'login' },
  { path: 'signup', canActivate: [guestGuard], data: { signup: true }, loadComponent: accountForm },
  { path: 'profile', canActivate: [customerGuard], loadComponent: () => import('./account/profile').then(m => m.Profile) },
  { path: 'checkout', title: 'Checkout', canActivate: [customerGuard], loadComponent: () => import('./checkout/checkout').then(m => m.Checkout) },
  { path: 'privacy-policy', title: 'Privacy policy', loadComponent: () => import('./checkout/privacy-policy').then(m => m.PrivacyPolicy) },
  { path: 'about', data: { page: 'about' }, loadComponent: () => import('./store/store-info').then(m => m.StoreInfo) },
  { path: 'contact', data: { page: 'contact' }, loadComponent: () => import('./store/store-info').then(m => m.StoreInfo) },
  { path: '', pathMatch: 'full', title: 'بلوبری | Blueberry', loadComponent: store },
  { path: 'products', data: { mode: 'catalog' }, loadComponent: store },
  { path: 'search', redirectTo: 'products', pathMatch: 'full' },
  { path: 'product/:productId', data: { mode: 'product' }, loadComponent: store },
  { path: '**', redirectTo: '' },
];
