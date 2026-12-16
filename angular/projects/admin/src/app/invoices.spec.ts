import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { expect, it } from 'vitest';
import { API_BASE } from '@shared/api-base';
import { Invoices } from './invoices';
it('sends an order-linked invoice with Gregorian date-time and preserves an existing due time',async()=>{
 TestBed.configureTestingModule({providers:[provideHttpClient(),provideHttpClientTesting(),provideRouter([]),{provide:API_BASE,useValue:'http://api.test'}]});
 const fixture=TestBed.createComponent(Invoices);const http=TestBed.inject(HttpTestingController);
 http.expectOne('http://api.test/product-variant/all').flush([{id:4,name:'Large',productName:'Tea'}]);http.expectOne('http://api.test/admin/order/all').flush([{id:7,orderNumber:'ORD-7',userId:19}]);
 const invoice={id:8,orderId:7,userId:19,invoiceDate:'2026-03-01T10:00:00',dueDate:'2026-03-20T14:30:00',status:'PENDING' as const,items:[{productVariantId:4,quantity:2,unitPrice:'6.25'}]};http.expectOne('http://api.test/admin/invoice/all').flush([invoice]);await fixture.whenStable();
 const component=fixture.componentInstance;component.edit(invoice);const updated=component.save();let request=http.expectOne(req=>req.url==='http://api.test/admin/invoice/update'&&req.params.get('id')==='8');expect(request.request.body).toEqual({orderId:7,dueDate:'2026-03-20T14:30:00',status:'PENDING',items:[{productVariantId:4,quantity:2,unitPrice:'6.25'}]});request.flush(invoice);await Promise.resolve();http.expectOne('http://api.test/admin/invoice/all').flush([invoice]);await updated;
 component.edit();component.form={orderId:7,dueDate:'2026-04-02',status:'PENDING',items:[{productVariantId:4,quantity:1,unitPrice:'12.340'}]};const created=component.save();request=http.expectOne('http://api.test/admin/invoice/save');expect(request.request.body.dueDate).toBe('2026-04-02T00:00:00');expect(request.request.body.items[0].unitPrice).toBe('12.340');request.flush(invoice);await Promise.resolve();http.expectOne('http://api.test/admin/invoice/all').flush([invoice]);await created;http.verify();
});
