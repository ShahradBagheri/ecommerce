import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';
import { describe, expect, it } from 'vitest';
import { AdminDropdown, DropdownOption } from './dropdown';

@Component({
  imports: [AdminDropdown, DropdownOption, FormsModule],
  template: `
    <label>Product
      <app-dropdown label="Product" name="product" [(ngModel)]="selected" [disabled]="disabled()">
        <app-dropdown-option [value]="0" label="Select product" disabled />
        @for (id of ids(); track id) {
          <app-dropdown-option [value]="id" label="Product {{ id }}" />
        }
      </app-dropdown>
    </label>
    <button class="outside" type="button">Outside</button>
  `,
})
class Host {
  selected = signal(0);
  ids = signal(Array.from({ length: 10 }, (_, index) => index + 1));
  disabled = signal(false);
}

async function setup() {
  const fixture = TestBed.createComponent(Host);
  fixture.detectChanges();
  await fixture.whenStable();
  fixture.detectChanges();
  const root = fixture.nativeElement as HTMLElement;
  const trigger = root.querySelector<HTMLButtonElement>('.dropdown-trigger')!;
  const open = async () => { trigger.click(); fixture.detectChanges(); await fixture.whenStable(); fixture.detectChanges(); };
  return { fixture, root, trigger, open, host: fixture.componentInstance };
}

describe('AdminDropdown', () => {
  it('uses the simple variant for ten selectable options and preserves numeric values', async () => {
    const { fixture, root, trigger, open, host } = await setup();
    expect(trigger.textContent).toContain('Select product');
    await open();
    expect(root.querySelector('.dropdown-search')).toBeNull();
    expect(root.querySelectorAll('[role=option]')).toHaveLength(10);
    root.querySelector<HTMLButtonElement>('[role=option]')!.click();
    fixture.detectChanges();
    expect(host.selected()).toBe(1);
    expect(trigger.textContent).toContain('Product 1');
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    host.selected.set(4);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(trigger.textContent).toContain('Product 4');
  });

  it('automatically adds search for eleven options and filters without changing the model', async () => {
    const { fixture, root, trigger, open, host } = await setup();
    host.ids.update(ids => [...ids, 11]);
    fixture.detectChanges();
    await open();
    const search = root.querySelector<HTMLInputElement>('.dropdown-search')!;
    expect(search).not.toBeNull();
    search.value = 'PRODUCT 11';
    search.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(root.querySelectorAll('[role=option]')).toHaveLength(1);
    expect(host.selected()).toBe(0);
    search.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    fixture.detectChanges();
    expect(host.selected()).toBe(11);
    expect(trigger.textContent).toContain('Product 11');
    await open();
    expect(root.querySelector<HTMLInputElement>('.dropdown-search')!.value).toBe('');
    expect(root.querySelectorAll('[role=option]')).toHaveLength(12);
  });

  it('supports keyboard navigation, escape, outside dismissal and disabled forms', async () => {
    const { fixture, root, trigger, open, host } = await setup();
    trigger.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    const list = root.querySelector<HTMLElement>('[role=listbox]')!;
    list.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
    list.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    fixture.detectChanges();
    expect(host.selected()).toBe(2);
    await open();
    root.querySelector('[role=listbox]')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    fixture.detectChanges();
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    await open();
    root.querySelector('.outside')!.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    fixture.detectChanges();
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    host.disabled.set(true);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(trigger.disabled).toBe(true);
  });
});
