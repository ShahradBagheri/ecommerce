import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { expect, it, vi } from 'vitest';
import { API_BASE } from '@shared/api-base';
import { Products } from './products';

it('sorts filtered products on the server and toggles direction', async () => {
  TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([]), { provide: API_BASE, useValue: 'http://api.test' }] });
  const fixture = TestBed.createComponent(Products); const http = TestBed.inject(HttpTestingController);
  for (const path of ['category', 'subcategory', 'unit', 'brand']) http.expectOne(`http://api.test/${path}/all`).flush([]);
  http.expectOne(request => request.url === 'http://api.test/product/search').flush({ content: [], totalElements: 0, totalPages: 0 });
  await fixture.whenStable();
  vi.useFakeTimers();
  try {
    const component = fixture.componentInstance; component.page.set(2); component.filterChanged('productName','tea'); component.sortBy('subcategory.category.name');
    await vi.advanceTimersByTimeAsync(400);
    const ascending = http.expectOne(request => request.url === 'http://api.test/product/search');
    expect(ascending.request.params.get('page')).toBe('0');
    expect(ascending.request.params.get('productName')).toBe('tea');
    expect(ascending.request.params.getAll('sort')).toEqual(['subcategory.category.name,asc', 'id,asc']);
    ascending.flush({ content: [], totalElements: 0, totalPages: 0 });
    component.sortBy('subcategory.category.name'); await vi.advanceTimersByTimeAsync(400);
    const descending = http.expectOne(request => request.url === 'http://api.test/product/search');
    expect(descending.request.params.getAll('sort')).toEqual(['subcategory.category.name,desc', 'id,asc']);
    descending.flush({ content: [], totalElements: 0, totalPages: 0 });
    http.verify();
  } finally { vi.useRealTimers(); }
});
