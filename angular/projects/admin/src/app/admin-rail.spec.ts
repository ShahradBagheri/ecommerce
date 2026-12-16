import { provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { expect, it } from 'vitest';
import { API_BASE } from '@shared/api-base';
import { AdminRail } from './admin-rail';
it('groups navigation and expands the sidebar for the mobile menu',()=>{
 TestBed.configureTestingModule({providers:[provideHttpClient(),provideRouter([]),{provide:API_BASE,useValue:'http://api.test'}]});
 const fixture=TestBed.createComponent(AdminRail);fixture.detectChanges();const component=fixture.componentInstance;
 component.toggleGroup('catalog');fixture.detectChanges();expect(fixture.nativeElement.textContent).toContain('Products');expect(fixture.nativeElement.textContent).not.toContain('Invoices');
 component.toggleGroup('sales');fixture.detectChanges();expect(fixture.nativeElement.textContent).toContain('Invoices');expect(fixture.nativeElement.textContent).not.toContain('Products');
 component.toggleSidebar();expect(component.collapsed()).toBe(true);component.openMobile();expect(component.collapsed()).toBe(false);expect(component.mobileOpen()).toBe(true);component.closeMobile();expect(component.mobileOpen()).toBe(false);
});
