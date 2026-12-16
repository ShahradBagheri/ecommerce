import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { expect, it } from 'vitest';
import { API_BASE } from '@shared/api-base';
import { Showcase } from './showcase';
it('submits the required product and optional showcase associations as multipart data',async()=>{
 TestBed.configureTestingModule({providers:[provideHttpClient(),provideHttpClientTesting(),provideRouter([]),{provide:API_BASE,useValue:'http://api.test'}]});
 const fixture=TestBed.createComponent(Showcase);const http=TestBed.inject(HttpTestingController);
 for(const path of ['product','category','subcategory'])http.expectOne(`http://api.test/${path}/all`).flush([]);
 http.expectOne(request=>request.url==='http://api.test/showcase-item/search').flush({content:[],totalElements:0,totalPages:0});await fixture.whenStable();
 const component=fixture.componentInstance;await component.save();expect(component.validation()).toBe('Select a product.');component.form={productId:3,categoryId:4,subcategoryId:0,mini:true,priority:2};component.file=new File(['image'],'cover.png',{type:'image/png'});
 const saving=component.save();const request=http.expectOne('http://api.test/admin/showcase-item/save');const body=request.request.body as FormData;expect(body.get('productId')).toBe('3');expect(body.get('categoryId')).toBe('4');expect(body.has('subcategoryId')).toBe(false);expect(body.get('mini')).toBe('true');expect((body.get('image') as File).name).toBe('cover.png');request.flush({id:1});await Promise.resolve();http.expectOne(request=>request.url==='http://api.test/showcase-item/search').flush({content:[],totalElements:0,totalPages:0});await saving;http.verify();
});
