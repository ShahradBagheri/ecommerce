import { ComponentFixture, TestBed } from '@angular/core/testing';
import { expect, it } from 'vitest';
import { TableFilter } from './table-filter';

it('renders a labeled filter and emits the changed value', async () => {
  const fixture: ComponentFixture<TableFilter> = TestBed.createComponent(TableFilter);
  fixture.componentRef.setInput('label', 'Name');
  fixture.detectChanges();
  const input = fixture.nativeElement.querySelector('input') as HTMLInputElement;
  expect(input.getAttribute('aria-label')).toBe('Name');
  let value = '';
  fixture.componentInstance.valueChange.subscribe(next => { value = next; });
  input.value = 'Tea'; input.dispatchEvent(new Event('input'));
  expect(value).toBe('Tea');
  fixture.componentRef.setInput('type', 'select');
  fixture.componentRef.setInput('options', [{ value:'1', label:'Food' }]);
  fixture.detectChanges();
  const select = fixture.nativeElement.querySelector('select') as HTMLSelectElement;
  expect(select.options[1].textContent).toBe('Food');
  select.value = '1'; select.dispatchEvent(new Event('change'));
  expect(value).toBe('1');
});
