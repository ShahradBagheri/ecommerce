import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { expect, it } from 'vitest';
import { API_BASE } from '@shared/api-base';
import { StockPanel } from './stock';
it('adjusts a specific stock balance using a positive decimal amount', async () => {
  TestBed.configureTestingModule({providers:[provideHttpClient(),provideHttpClientTesting(),provideRouter([]),{provide:API_BASE,useValue:'http://api.test'}]});
  const fixture=TestBed.createComponent(StockPanel); const http=TestBed.inject(HttpTestingController);
  http.expectOne(request=>request.url==='http://api.test/product-stock/search').flush({content:[],totalElements:0,totalPages:0}); await fixture.whenStable();
  const component=fixture.componentInstance; component.adjust({id:9,productId:1,productName:'Tea',baseUnitName:'Gram',productVariantId:null,productVariantName:null,quantity:'4.50'}); component.amount='-1'; await component.save(); expect(component.validation()).toBe('Enter a positive adjustment amount.');
  component.amount='1.25'; component.action='decrease'; const result=component.save(); const request=http.expectOne('http://api.test/admin/product-stock/decrease'); expect(request.request.body).toEqual({id:9,amount:'1.25'}); request.flush({id:9,quantity:'3.25'}); await Promise.resolve();
  http.expectOne(request=>request.url==='http://api.test/product-stock/search').flush({content:[],totalElements:0,totalPages:0}); await result; expect(component.selected()).toBeNull(); http.verify();
});
