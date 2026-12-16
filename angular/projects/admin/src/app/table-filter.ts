import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

export interface TableFilterOption { value: string; label: string }
@Component({
  selector: 'app-table-filter', changeDetection: ChangeDetectionStrategy.OnPush,
  template: `@if (type() === 'select') {
    <select class="table-filter" [value]="value()" [attr.aria-label]="label()" (change)="valueChange.emit($any($event.target).value)">
      <option value="">{{ allLabel() }}</option>
      @for (option of options(); track option.value) { <option [value]="option.value">{{ option.label }}</option> }
    </select>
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
