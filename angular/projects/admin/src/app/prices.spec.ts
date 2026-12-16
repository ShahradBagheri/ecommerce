import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { expect, it } from 'vitest';
import { API_BASE } from '@shared/api-base';
import { Prices } from './prices';
it('validates date ranges and sends decimal prices and open dates', async () => {
  TestBed.configureTestingModule({providers:[provideHttpClient(),provideHttpClientTesting(),provideRouter([]),{provide:API_BASE,useValue:'http://api.test'}]});
  const fixture=TestBed.createComponent(Prices); const http=TestBed.inject(HttpTestingController);
  http.expectOne('http://api.test/product-variant/all').flush([{id:1,name:'Large',productName:'Tea'}]);
  http.expectOne(request=>request.url==='http://api.test/product-price/search').flush({content:[],totalElements:0,totalPages:0}); await fixture.whenStable();
  const component=fixture.componentInstance; component.form={variantId:1,basePrice:'12.340',salePrice:'',startDate:'2026-03-10',endDate:'2026-03-09'};
  await component.save(); expect(component.validation()).toBe('End date must be on or after start date.');
  component.form.endDate=''; const saving=component.save(); const post=http.expectOne('http://api.test/admin/product-price/save');
  expect(post.request.body).toEqual({variantId:1,basePrice:'12.340',salePrice:null,startDate:'2026-03-10',endDate:null}); post.flush({id:1}); await Promise.resolve();
  http.expectOne(request=>request.url==='http://api.test/product-price/search').flush({content:[],totalElements:0,totalPages:0}); await saving; http.verify();
});
