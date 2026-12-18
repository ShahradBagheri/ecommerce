import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AdminDropdown, DropdownOption } from './dropdown';

export interface TableFilterOption { value: string; label: string }
@Component({
  selector: 'app-table-filter', changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, AdminDropdown, DropdownOption],
  template: `@if (type() === 'select') {
    <app-dropdown [label]="label()" [ngModel]="value()" [ngModelOptions]="{standalone: true}" (ngModelChange)="valueChange.emit($event)">
      <app-dropdown-option value="" [label]="allLabel()" />
      @for (option of options(); track option.value) { <app-dropdown-option [value]="option.value" [label]="option.label" /> }
    </app-dropdown>
  } @else {
    <input class="table-filter" type="search" [value]="value()" [placeholder]="label()" [attr.aria-label]="label()" (input)="valueChange.emit($any($event.target).value)">
  }`,
})
export class TableFilter {
  readonly label = input.required<string>();
  readonly value = input('');
  readonly type = input<'text' | 'select'>('text');
  readonly options = input<readonly TableFilterOption[]>([]);
  readonly allLabel = input('All');
  readonly valueChange = output<string>();
}
