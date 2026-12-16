import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { expect, it } from 'vitest';
import { API_BASE } from '@shared/api-base';
import { Orders } from './orders';
it('preserves the customer and decimal item prices when editing an order',async()=>{
 TestBed.configureTestingModule({providers:[provideHttpClient(),provideHttpClientTesting(),provideRouter([]),{provide:API_BASE,useValue:'http://api.test'}]});
 const fixture=TestBed.createComponent(Orders);const http=TestBed.inject(HttpTestingController);
 http.expectOne('http://api.test/product-variant/all').flush([{id:4,name:'Large',productName:'Tea'}]);
 const order={id:7,orderNumber:'ORD-7',userId:19,orderDate:'2026-03-20T12:00:00',status:'PENDING' as const,totalPrice:12.5,items:[{productVariantId:4,quantity:2,unitPrice:'6.25'}]};
 http.expectOne('http://api.test/admin/order/all').flush([order]);await fixture.whenStable();const component=fixture.componentInstance;component.edit(order);const saved=component.save();
 const request=http.expectOne(req=>req.url==='http://api.test/admin/order/update'&&req.params.get('id')==='7');expect(request.request.body).toEqual({userId:19,status:'PENDING',items:[{productVariantId:4,quantity:2,unitPrice:'6.25'}]});request.flush(order);await Promise.resolve();http.expectOne('http://api.test/admin/order/all').flush([order]);await saved;
 component.filterStatus('SHIPPED');expect(component.filtered()).toHaveLength(0);component.filterStatus('PENDING');expect(component.filtered()).toHaveLength(1);http.verify();
});
