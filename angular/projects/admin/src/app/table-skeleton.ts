import { ChangeDetectionStrategy, Component, input } from '@angular/core';
@Component({
  selector: 'app-table-skeleton', changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<div class="table-skeleton" role="status" [attr.aria-label]="label()">
    <span class="visually-hidden">{{ label() }}</span>
    <div class="skeleton-heading" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
    @for (row of [1, 2, 3, 4]; track row) { <div class="skeleton-row" aria-hidden="true"><i></i><i></i><i></i><i></i></div> }
  </div>`,
})
export class TableSkeleton { readonly label = input.required<string>(); }
