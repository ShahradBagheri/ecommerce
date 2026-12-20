import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { API_BASE } from '@shared/api-base';
import { expect, it, vi } from 'vitest';
import { LanguageService } from '../language';
import { ReferenceData } from './reference-data';

it.each(['category', 'subcategory'] as const)('sorts the %s table through its column headers', async kind => {
  TestBed.configureTestingModule({
    providers: [
      provideHttpClient(),
      provideHttpClientTesting(),
      provideRouter([]),
      { provide: ActivatedRoute, useValue: { snapshot: { data: { kind } } } },
      { provide: API_BASE, useValue: 'http://api.test' },
      { provide: LanguageService, useValue: { language: () => 'en', t: (label: string) => label } },
    ],
  });
  const fixture = TestBed.createComponent(ReferenceData);
  const http = TestBed.inject(HttpTestingController);
  http.expectOne(`http://api.test/${kind}/all`).flush([
    { id: 2, name: 'Bravo', priority: 10, categoryId: 2 },
    { id: 3, name: 'Charlie', priority: 2, categoryId: 3 },
    { id: 10, name: 'Alpha', priority: 5, categoryId: 1 },
  ]);
  if (kind === 'subcategory') {
    http.expectOne('http://api.test/category/all').flush([
      { id: 1, name: 'Zebras' },
      { id: 2, name: 'Bears' },
      { id: 3, name: 'Antelopes' },
    ]);
  }
  await fixture.whenStable();
  fixture.detectChanges();

  const table: HTMLTableElement = fixture.nativeElement.querySelector('table');
  const rowIds = () => Array.from(table.querySelectorAll('tbody tr td:first-child'), cell => cell.textContent?.trim());
  const activeColumn = () => table.querySelector('th[aria-sort]');
  const clickHeader = (label: string) => {
    const buttons = Array.from(table.querySelectorAll<HTMLButtonElement>('thead button'));
    const button = buttons.find(button => button.querySelector('span')?.textContent === label);
    if (!button) throw new Error(`Missing sort header for ${label}`);
    button.click();
    fixture.detectChanges();
  };

  expect(rowIds()).toEqual(['3', '10', '2']);
  expect(activeColumn()?.textContent).toContain('Priority');
  expect(activeColumn()?.getAttribute('aria-sort')).toBe('ascending');
  clickHeader('Priority');
  expect(rowIds()).toEqual(['2', '10', '3']);
  expect(activeColumn()?.getAttribute('aria-sort')).toBe('descending');
  clickHeader('ID');
  expect(rowIds()).toEqual(['2', '3', '10']);
  clickHeader('Name');
  expect(rowIds()).toEqual(['10', '2', '3']);
  if (kind === 'subcategory') {
    clickHeader('Category');
    expect(rowIds()).toEqual(['3', '2', '10']);
    clickHeader('Category');
    expect(rowIds()).toEqual(['10', '2', '3']);
  }
  http.verify();
});

it('shows which dependent record blocked a category deletion', async () => {
  TestBed.configureTestingModule({
    providers: [
      provideHttpClient(),
      provideHttpClientTesting(),
      provideRouter([]),
      { provide: ActivatedRoute, useValue: { snapshot: { data: { kind: 'category' } } } },
      { provide: API_BASE, useValue: 'http://api.test' },
      { provide: LanguageService, useValue: { language: () => 'en', t: (label: string) => label } },
    ],
  });
  const fixture = TestBed.createComponent(ReferenceData);
  const http = TestBed.inject(HttpTestingController);
  http.expectOne('http://api.test/category/all').flush([{ id: 2, name: 'Drinks', priority: 1 }]);
  await fixture.whenStable();

  const confirmation = vi.spyOn(window, 'confirm').mockReturnValue(true);
  const deletion = fixture.componentInstance.remove(2);
  confirmation.mockRestore();
  const message = 'Cannot delete category #2 because it is used by subcategory #7 (Tea).';
  const request = http.expectOne({ method: 'DELETE', url: 'http://api.test/admin/category/2' });
  request.flush(JSON.stringify({ status: 409, message }), { status: 409, statusText: 'Conflict' });
  await deletion;
  fixture.detectChanges();

  expect(fixture.nativeElement.querySelector('[role="alert"]').textContent).toContain(message);
  expect(fixture.nativeElement.querySelector('tbody').textContent).toContain('Drinks');
  http.verify();
});
