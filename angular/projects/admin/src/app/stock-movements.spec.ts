import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { expect, it } from 'vitest';
import { API_BASE } from '@shared/api-base';
import { StockMovements } from './stock-movements';
it('creates a movement for one stock owner and preserves decimal amounts', async()=>{
 TestBed.configureTestingModule({providers:[provideHttpClient(),provideHttpClientTesting(),provideRouter([]),{provide:API_BASE,useValue:'http://api.test'}]});
 const fixture=TestBed.createComponent(StockMovements);const http=TestBed.inject(HttpTestingController);
 http.expectOne(request=>request.url==='http://api.test/product/findByType').flush([{id:1,name:'Tea'}]);http.expectOne(request=>request.url==='http://api.test/product-variant/findByProductStockType').flush([{id:2,name:'Large'}]);http.expectOne('http://api.test/movement-type/all').flush([{id:3,name:'Receipt',movementDirection:'POSITIVE'}]);
 http.expectOne(request=>request.url==='http://api.test/stock-movement/search').flush({content:[],totalElements:0,totalPages:0});await fixture.whenStable();
 const component=fixture.componentInstance;component.owner='variant';component.form={productId:1,productVariantId:2,moveAmount:'2.50',movementTypeId:3};const saved=component.save();const request=http.expectOne('http://api.test/admin/stock-movement/save');expect(request.request.body).toEqual({productId:null,productVariantId:2,moveAmount:'2.50',movementTypeId:3});request.flush({id:4});await Promise.resolve();http.expectOne(request=>request.url==='http://api.test/stock-movement/search').flush({content:[],totalElements:0,totalPages:0});await saved;http.verify();
});
