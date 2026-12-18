import { afterNextRender, booleanAttribute, ChangeDetectionStrategy, Component, computed, contentChildren, DestroyRef, ElementRef, forwardRef, inject, Injector, input, signal, viewChild } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { LanguageService } from './language';

@Component({ selector: 'app-dropdown-option', template: '', changeDetection: ChangeDetectionStrategy.OnPush })
export class DropdownOption {
  readonly value = input.required<unknown>();
  readonly label = input.required<string>();
  readonly disabled = input(false, { transform: booleanAttribute });
}

let nextId = 0;
@Component({
  selector: 'app-dropdown',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => AdminDropdown), multi: true }],
  templateUrl: './dropdown.html',
  styleUrl: './dropdown.css',
  host: {
    '(document:pointerdown)': 'outside($event)',
    '(focusout)': 'focusOut($event)',
    '(keydown)': 'keyDown($event)',
  },
})
export class AdminDropdown implements ControlValueAccessor {
  private readonly host = inject(ElementRef<HTMLElement>);
  private readonly injector = inject(Injector);
  readonly i18n = inject(LanguageService);
  readonly label = input.required<string>();
  readonly required = input(false, { transform: booleanAttribute });
  readonly options = contentChildren(DropdownOption, { descendants: true });
  readonly value = signal<unknown>(null);
  readonly disabled = signal(false);
  readonly opened = signal(false);
  readonly query = signal('');
  readonly active = signal<DropdownOption | undefined>(undefined);
  readonly position = signal({ left: 0, top: 0, bottom: null as number | null, width: 0, height: 320 });
  readonly listId = 'admin-dropdown-' + nextId++;
  readonly trigger = viewChild.required<ElementRef<HTMLButtonElement>>('trigger');
  readonly list = viewChild<ElementRef<HTMLElement>>('list');
  readonly search = viewChild<ElementRef<HTMLInputElement>>('search');
  readonly selected = computed(() => this.options().find(option => Object.is(option.value(), this.value())));
  readonly searchable = computed(() => this.options().filter(option => !option.disabled()).length > 10);
  readonly visible = computed(() => {
    const query = this.query().trim().toLocaleLowerCase();
    return this.options().filter(option => (!option.disabled() || option !== this.selected()) &&
      (!query || option.label().toLocaleLowerCase().includes(query)));
  });
  readonly activeId = computed(() => {
    const index = this.visible().indexOf(this.active()!);
    return index < 0 ? null : this.listId + '-option-' + index;
  });
  constructor() { inject(DestroyRef).onDestroy(() => this.stopPositioning()); }
  private change: (value: unknown) => void = () => undefined;
  private touched: () => void = () => undefined;

  writeValue(value: unknown): void { this.value.set(value); }
  registerOnChange(fn: (value: unknown) => void): void { this.change = fn; }
  registerOnTouched(fn: () => void): void { this.touched = fn; }
  setDisabledState(disabled: boolean): void {
    this.disabled.set(disabled);
    if (disabled) this.close();
  }

  toggle(): void { if (this.opened()) this.close(true); else this.open(); }
  open(fromEnd = false): void {
    if (this.disabled() || this.opened()) return;
    this.query.set('');
    this.place();
    document.addEventListener('scroll', this.reposition, true);
    window.addEventListener('resize', this.reposition);
    const enabled = this.visible().filter(option => !option.disabled());
    this.active.set(enabled.includes(this.selected()!) ? this.selected() : fromEnd ? enabled.at(-1) : enabled[0]);
    this.opened.set(true);
    afterNextRender(() => {
      if (!this.opened()) return;
      (this.search()?.nativeElement ?? this.list()?.nativeElement)?.focus();
      this.scrollActive();
    }, { injector: this.injector });
  }

  close(restoreFocus = false): void {
    if (!this.opened()) return;
    if (restoreFocus) this.trigger().nativeElement.focus();
    this.opened.set(false);
    this.stopPositioning();
    this.query.set('');
  }

  choose(option: DropdownOption): void {
    if (option.disabled() || this.disabled()) return;
    this.value.set(option.value());
    this.change(option.value());
    this.touched();
    this.close(true);
  }

  searchChanged(query: string): void {
    this.query.set(query);
    this.active.set(this.visible().find(option => !option.disabled()));
  }

  outside(event: PointerEvent): void {
    if (this.opened() && !this.host.nativeElement.contains(event.target as Node)) this.close();
  }
  focusOut(event: FocusEvent): void {
    if (!this.host.nativeElement.contains(event.relatedTarget as Node | null)) {
      this.touched();
      this.close();
    }
  }

  keyDown(event: KeyboardEvent): void {
    if (this.disabled()) return;
    if (!this.opened()) {
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault();
        this.open(event.key === 'ArrowUp');
      }
      return;
    }
    if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); this.close(true); return; }
    if (event.key === 'Tab') { this.close(true); return; }
    if (event.key === 'Enter' || (event.key === ' ' && event.target !== this.search()?.nativeElement)) {
      event.preventDefault();
      const active = this.active();
      if (active && this.visible().includes(active)) this.choose(active);
      return;
    }
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp' &&
        !((event.key === 'Home' || event.key === 'End') && event.target !== this.search()?.nativeElement)) return;
    event.preventDefault();
    const enabled = this.visible().filter(option => !option.disabled());
    const current = enabled.indexOf(this.active()!);
    const index = event.key === 'Home' ? 0 : event.key === 'End' ? enabled.length - 1 :
      event.key === 'ArrowDown' ? Math.min(enabled.length - 1, current + 1) : Math.max(0, current - 1);
    this.active.set(enabled[index]);
    afterNextRender(() => this.scrollActive(), { injector: this.injector });
  }

  private readonly reposition = (event: Event): void => {
    if (event.target instanceof Node && this.host.nativeElement.contains(event.target)) return;
    this.place();
  };

  private place(): void {
    const trigger = this.trigger().nativeElement;
    const rect = trigger.getBoundingClientRect();
    const below = window.innerHeight - rect.bottom - 12;
    const above = rect.top - 12;
    const openAbove = below < 280 && above > below;
    const width = Math.min(Math.max(rect.width, 200), window.innerWidth - 16);
    const start = getComputedStyle(trigger).direction === 'rtl' ? rect.right - width : rect.left;
    this.position.set({
      left: Math.max(8, Math.min(start, window.innerWidth - width - 8)),
      top: openAbove ? 0 : rect.bottom + 6,
      bottom: openAbove ? window.innerHeight - rect.top + 6 : null,
      width, height: Math.max(100, Math.min(320, openAbove ? above : below)),
    });
  }

  private stopPositioning(): void {
    document.removeEventListener('scroll', this.reposition, true);
    window.removeEventListener('resize', this.reposition);
  }

  private scrollActive(): void {
    const id = this.activeId();
    const list = this.list()?.nativeElement;
    const option = id ? document.getElementById(id) : null;
    if (!list || !option) return;
    const bounds = list.getBoundingClientRect();
    const row = option.getBoundingClientRect();
    if (row.top < bounds.top) list.scrollTop -= bounds.top - row.top;
    else if (row.bottom > bounds.bottom) list.scrollTop += row.bottom - bounds.bottom;
  }
}
