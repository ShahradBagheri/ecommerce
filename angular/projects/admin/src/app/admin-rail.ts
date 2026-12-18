import { ChangeDetectionStrategy, Component, effect, inject, signal } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { filter, firstValueFrom, map, startWith } from 'rxjs';
import { AdminSession } from './auth/session';
import { LanguageService } from './language';
interface NavItem { label:string; path:string; icon:string }
interface NavGroup { key:string; label:string; icon:string; items:NavItem[] }
@Component({
 selector:'app-admin-rail',imports:[RouterLink,RouterLinkActive],changeDetection:ChangeDetectionStrategy.OnPush,
 host:{'(document:keydown.escape)':'closeMobile()'},
 template:`<button class="mobile-nav-toggle" type="button" (click)="openMobile()" [attr.aria-label]="i18n.t('Open navigation')" [attr.aria-expanded]="mobileOpen()" aria-controls="admin-navigation">☰</button>
 @if(mobileOpen()){<button class="nav-backdrop" type="button" (click)="closeMobile()" [attr.aria-label]="i18n.t('Close navigation')"></button>}
 <aside id="admin-navigation" class="admin-sidebar" [class.sidebar-collapsed]="collapsed()" [class.sidebar-mobile-open]="mobileOpen()" [attr.aria-label]="i18n.t('Main navigation')">
  <div class="sidebar-top"><a class="sidebar-brand" routerLink="/" (click)="closeMobile()" [attr.aria-label]="i18n.t('Admin home')"><span aria-hidden="true">&#123;&#125;</span>@if(!collapsed()){<strong>store.</strong>}</a><button class="sidebar-collapse" type="button" (click)="toggleSidebar()" [attr.aria-label]="i18n.t(collapsed()?'Expand sidebar':'Collapse sidebar')" [attr.title]="i18n.t(collapsed()?'Expand sidebar':'Collapse sidebar')">{{collapsed()?'›':'‹'}}</button><button class="sidebar-close" type="button" (click)="closeMobile()" [attr.aria-label]="i18n.t('Close navigation')">×</button></div>
  <nav class="sidebar-nav"><a class="sidebar-link sidebar-overview" routerLink="/" routerLinkActive="active" [routerLinkActiveOptions]="{exact:true}" [attr.title]="i18n.t('Overview')" [attr.aria-label]="i18n.t('Overview')" (click)="closeMobile()"><span class="nav-icon" aria-hidden="true">⌂</span>@if(!collapsed()){<span>{{i18n.t('Overview')}}</span>}</a>
  @for(group of groups;track group.key){<div class="sidebar-section"><button class="sidebar-group" [class.contains-active]="group.items.some(isCurrent)" type="button" (click)="toggleGroup(group.key)" [attr.aria-expanded]="!collapsed() && openGroup()===group.key" [attr.title]="i18n.t(group.label)" [attr.aria-label]="i18n.t(group.label)"><span class="nav-icon" aria-hidden="true">{{group.icon}}</span>@if(!collapsed()){<span>{{i18n.t(group.label)}}</span><span class="group-chevron" aria-hidden="true">{{openGroup()===group.key?'−':'+'}}</span>}</button>
   @if(!collapsed() && openGroup()===group.key){<div class="sidebar-children">@for(item of group.items;track item.path){<a class="sidebar-child" [routerLink]="item.path" routerLinkActive="active" [attr.aria-label]="i18n.t(item.label)" (click)="closeMobile()"><span class="child-indicator" aria-hidden="true"></span>{{i18n.t(item.label)}}</a>}</div>}
  </div>}
  <a class="sidebar-link" routerLink="/import-excel" [queryParams]="{ panel: currentPath().slice(1) || null }" routerLinkActive="active" [routerLinkActiveOptions]="{ paths: 'exact', queryParams: 'ignored', matrixParams: 'ignored', fragment: 'ignored' }" [attr.title]="i18n.t('Import Excel')" [attr.aria-label]="i18n.t('Import Excel')" (click)="closeMobile()"><span class="nav-icon" aria-hidden="true">⇧</span>@if(!collapsed()){<span>{{i18n.t('Import Excel')}}</span>}</a>
  <a class="sidebar-link" routerLink="/store-management" routerLinkActive="active" [attr.title]="i18n.t('Store settings')" [attr.aria-label]="i18n.t('Store settings')" (click)="closeMobile()"><span class="nav-icon" aria-hidden="true">⚙</span>@if(!collapsed()){<span>{{i18n.t('Store settings')}}</span>}</a></nav>
  <button class="sidebar-signout" type="button" (click)="logout()" [disabled]="signingOut()" [attr.aria-label]="i18n.t('Sign out')" [attr.title]="i18n.t('Sign out')"><span class="nav-icon" aria-hidden="true">↪</span>@if(!collapsed()){<span>{{i18n.t('Sign out')}}</span>}</button>
  @if(logoutFailed()){<p role="alert">{{i18n.t('Could not sign out. Try again.')}}</p>}
 </aside>`
})
export class AdminRail {
 readonly i18n=inject(LanguageService); private readonly session=inject(AdminSession); private readonly router=inject(Router);
 readonly signingOut=this.session.signingOut;
 readonly logoutFailed=signal(false);
 readonly collapsed=signal(false); readonly mobileOpen=signal(false); readonly openGroup=signal('');
 readonly groups:NavGroup[]=[
  {key:'catalog',label:'Catalog',icon:'◇',items:[{label:'Products',path:'/product',icon:''},{label:'Brands',path:'/brand',icon:''},{label:'Product variants',path:'/product-variant',icon:''},{label:'Product prices',path:'/product-price',icon:''},{label:'Categories',path:'/category',icon:''},{label:'Subcategories',path:'/subcategory',icon:''},{label:'Units',path:'/unit',icon:''},{label:'Showcase items',path:'/showcase-item',icon:''}]},
  {key:'inventory',label:'Inventory',icon:'▣',items:[{label:'Product stock',path:'/product-stock',icon:''},{label:'Stock movements',path:'/stock-movement',icon:''},{label:'Movement types',path:'/movement-type',icon:''}]},
  {key:'sales',label:'Sales',icon:'▥',items:[{label:'Orders',path:'/order',icon:''},{label:'Invoices',path:'/invoice',icon:''},{label:'Sales settings',path:'/sale-settings',icon:''},{label:'Delivery schedule',path:'/delivery-schedule',icon:''}]},
 ];
 readonly currentPath=toSignal(this.router.events.pipe(filter((event):event is NavigationEnd=>event instanceof NavigationEnd),map(event=>event.urlAfterRedirects.split('?')[0]),startWith(this.router.url.split('?')[0])),{initialValue:'/'});
 constructor(){effect(()=>{const path=this.currentPath();const group=this.groups.find(section=>section.items.some(item=>item.path===path));this.openGroup.set(group?.key??'');});}
 readonly isCurrent = (item:NavItem):boolean => item.path===this.currentPath();
 openMobile():void {this.collapsed.set(false);this.mobileOpen.set(true);}
 toggleGroup(key:string):void {if(this.collapsed()){this.collapsed.set(false);this.openGroup.set(key);return;}this.openGroup.update(current=>current===key?'':key);}
 toggleSidebar():void {this.collapsed.update(value=>!value);}
 closeMobile():void {this.mobileOpen.set(false);}
 async logout(): Promise<void> {
  if (this.signingOut()) return;
  this.logoutFailed.set(false);
  try {
   await firstValueFrom(this.session.signOut());
   this.closeMobile();
   await this.router.navigateByUrl('/signin', { replaceUrl: true });
  } catch {
   this.logoutFailed.set(true);
  }
 }
}
