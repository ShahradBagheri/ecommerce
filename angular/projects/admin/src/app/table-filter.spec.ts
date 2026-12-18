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
  const trigger = fixture.nativeElement.querySelector('.dropdown-trigger') as HTMLButtonElement;
  expect(trigger.getAttribute('aria-label')).toBe('Name');
  trigger.click();
  fixture.detectChanges();
  const options = fixture.nativeElement.querySelectorAll('[role=option]');
  expect(options[1].textContent).toContain('Food');
  options[1].click();
  fixture.detectChanges();
  expect(value).toBe('1');
});
