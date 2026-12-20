import { Routes } from '@angular/router';
import { adminGuard } from './auth/session';
import { AdminLayout } from './admin-layout';
export const routes: Routes = [
  { path: 'signin', loadComponent: () => import('./auth/sign-in').then(m => m.SignIn) },
  { path: 'auth/login', redirectTo: 'signin', pathMatch: 'full' },
  { path: '', component: AdminLayout, canActivateChild: [adminGuard], children: [
    { path: 'import-excel', title: 'Import Excel | Admin Dashboard', loadComponent: () => import('./import-excel').then(m => m.ImportExcel) },
    { path: 'store-management', title: 'Store settings | Admin Dashboard', loadComponent: () => import('./store-settings').then(m => m.StoreSettings) },
    { path: 'brand', title: 'Brands | Admin Dashboard', loadComponent: () => import('./brands').then(m => m.Brands) },
    { path: 'product', title: 'Products | Admin Dashboard', loadComponent: () => import('./products').then(m => m.Products) },
    { path: 'product-variant', title: 'Product variants | Admin Dashboard', loadComponent: () => import('./variants').then(m => m.Variants) },
    { path: 'product-price', title: 'Product prices | Admin Dashboard', loadComponent: () => import('./prices').then(m => m.Prices) },
    { path: 'product-stock', title: 'Product stock | Admin Dashboard', loadComponent: () => import('./stock').then(m => m.StockPanel) },
    { path: 'stock-movement', title: 'Stock movements | Admin Dashboard', loadComponent: () => import('./stock-movements').then(m => m.StockMovements) },
    { path: 'showcase', title: 'Showcases | Admin Dashboard', loadComponent: () => import('./showcase').then(m => m.Showcase) },
    { path: 'showcase-item', redirectTo: 'showcase', pathMatch: 'full' },
    { path: 'delivery-schedule', title: 'Delivery schedule | Admin Dashboard', loadComponent: () => import('./delivery-schedule').then(m => m.DeliverySchedulePanel) },
    { path: 'sale-settings', title: 'Sales settings | Admin Dashboard', loadComponent: () => import('./sale-settings').then(m => m.SaleSettings) },
    { path: 'order', title: 'Orders | Admin Dashboard', loadComponent: () => import('./orders').then(m => m.Orders) },
    { path: 'invoice', title: 'Invoices | Admin Dashboard', loadComponent: () => import('./invoices').then(m => m.Invoices) },
    { path: 'category', data: { kind: 'category' }, loadComponent: () => import('./reference-data/reference-data').then(m => m.ReferenceData) },
    { path: 'subcategory', data: { kind: 'subcategory' }, loadComponent: () => import('./reference-data/reference-data').then(m => m.ReferenceData) },
    { path: 'movement-type', data: { kind: 'movement-type' }, loadComponent: () => import('./reference-data/reference-data').then(m => m.ReferenceData) },
    { path: 'unit', title: 'Unit Management | Admin Dashboard', loadComponent: () => import('./units/units').then(m => m.Units) },
    { path: '', title: 'Overview | Admin Dashboard', loadComponent: () => import('./dashboard').then(m => m.Dashboard) },
  ] },
  { path: '**', title: 'Page not found', loadComponent: () => import('./not-found').then(m => m.NotFound) },
];
