import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { expect, it, vi } from 'vitest';
import { API_BASE } from '@shared/api-base';
import { Variants } from './variants';
it('sends variant decimals as strings and applies filtered server sorting', async () => {
  TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([]), {provide:API_BASE,useValue:'http://api.test'}] });
  const fixture = TestBed.createComponent(Variants); const http = TestBed.inject(HttpTestingController);
  http.expectOne('http://api.test/product/all').flush([{id:1,name:'Tea'}]); http.expectOne('http://api.test/unit/all').flush([{id:2,name:'kg'}]);
  http.expectOne(request => request.url === 'http://api.test/product-variant/search').flush({content:[],totalElements:0,totalPages:0}); await fixture.whenStable();
  const component = fixture.componentInstance; component.form = {name:'Large',productId:1,unitId:2,amount:'1.250',baseUnitAmount:'1000.000'};
  const save = component.save(); const post = http.expectOne('http://api.test/admin/product-variant/save');
  expect(post.request.body).toEqual({name:'Large',productId:1,unitId:2,amount:'1.250',baseUnitAmount:'1000.000'}); post.flush({id:3}); await Promise.resolve();
  http.expectOne(request => request.url === 'http://api.test/product-variant/search').flush({content:[],totalElements:0,totalPages:0}); await save;
  vi.useFakeTimers(); try { component.page.set(2); component.filterChanged('productName','tea'); component.sortBy('product.name'); await vi.advanceTimersByTimeAsync(400);
    const search = http.expectOne(request => request.url === 'http://api.test/product-variant/search'); expect(search.request.params.get('page')).toBe('0'); expect(search.request.params.get('productName')).toBe('tea'); expect(search.request.params.getAll('sort')).toEqual(['product.name,asc','id,asc']); search.flush({content:[],totalElements:0,totalPages:0}); http.verify();
  } finally { vi.useRealTimers(); }
});
