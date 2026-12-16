import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
@Component({ selector: 'app-sort-header', changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<button type="button" class="sort-header" (click)="sortRequested.emit()"><span>{{ label() }}</span><span class="sort-icon" aria-hidden="true">{{ direction() === 'asc' ? '↑' : direction() === 'desc' ? '↓' : '↕' }}</span></button>` })
export class SortHeader {
  readonly label = input.required<string>();
  readonly direction = input<'' | 'asc' | 'desc'>('');
  readonly sortRequested = output<void>();
}
