import { Routes } from '@angular/router';
import { adminGuard } from './auth/session';

export const routes: Routes = [
  { path: 'signin', loadComponent: () => import('./auth/sign-in').then(m => m.SignIn) },
  { path: 'auth/login', redirectTo: 'signin', pathMatch: 'full' },
  { path: 'unit', canActivate: [adminGuard], title: 'Unit Management | Admin Dashboard', loadComponent: () => import('./units/units').then(m => m.Units) },
  { path: '', redirectTo: 'unit', pathMatch: 'full' },
  { path: '**', title: 'Page not found', loadComponent: () => import('./not-found').then(m => m.NotFound) },
];
