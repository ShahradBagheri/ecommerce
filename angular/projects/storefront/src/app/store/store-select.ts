import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';

export interface SelectOption { value: string; label: string; }

@Component({
  selector: 'app-store-select',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <details #menu class="store-select">
      <summary [attr.aria-label]="label() + ': ' + selectedLabel()">{{ selectedLabel() }}</summary>
      <div class="store-select-options">
        @for (option of options(); track option.value) {
          <button type="button" [attr.aria-pressed]="option.value === value()" (click)="select(option.value); menu.open = false">{{ option.label }}</button>
        }
      </div>
    </details>
  `,
  styleUrl: './store-select.css',
})
export class StoreSelect {
  readonly label = input.required<string>();
  readonly options = input.required<SelectOption[]>();
  readonly value = input.required<string>();
  readonly valueChange = output<string>();
  readonly selectedLabel = computed(() => this.options().find(option => option.value === this.value())?.label ?? '');
  select(value: string): void { this.valueChange.emit(value); }
}
