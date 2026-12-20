import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { expect, it } from 'vitest';
import { API_BASE } from '@shared/api-base';
import { Showcase } from './showcase';

it('edits several showcase destinations and submits their IDs in multipart data', async () => {
  TestBed.configureTestingModule({
    providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([]), { provide: API_BASE, useValue: 'http://api.test' }],
  });
  const fixture = TestBed.createComponent(Showcase);
  const component = fixture.componentInstance;
  const http = TestBed.inject(HttpTestingController);
  for (const path of ['brand', 'product', 'category', 'subcategory']) {
    http.expectOne('http://api.test/' + path + '/all').flush([]);
  }
  const emptyPage = { content: [], totalElements: 0, totalPages: 0 };
  http.expectOne(request => request.url === 'http://api.test/showcase/search').flush(emptyPage);
  await fixture.whenStable();

  await component.save();
  expect(component.validation()).toBe('Select a showcase destination.');
  component.edit({
    id: 8, imageUrl: null, mini: true, caption: 'پرندگان', priority: 2,
    items: [{ id: 9, type: 'BRAND', targetId: 3, name: 'Acme' }, { id: 10, type: 'BRAND', targetId: 5, name: 'Zest' }],
  });
  component.addTarget('BRAND', 7);
  component.removeTarget('BRAND', 5);
  component.addTarget('CATEGORY', 2);
  component.file = new File(['image'], 'cover.png', { type: 'image/png' });

  const saving = component.save();
  const request = http.expectOne({ method: 'PUT', url: 'http://api.test/admin/showcase/update' });
  const body = request.request.body as FormData;
  expect(body.get('caption')).toBe('پرندگان');
  expect(body.get('brandIds')).toBe('3,7');
  expect(body.get('categoryIds')).toBe('2');
  expect(body.has('productIds')).toBe(false);
  expect(body.get('id')).toBe('8');
  expect(body.get('mini')).toBe('true');
  expect((body.get('image') as File).name).toBe('cover.png');
  request.flush({ id: 8 });
  await Promise.resolve();
  http.expectOne(request => request.url === 'http://api.test/showcase/search').flush(emptyPage);
  await saving;
  http.verify();
});
