import { ChangeDetectionStrategy, Component, inject, input, output } from '@angular/core';
import { PriceAdjustment } from '@shared/price-adjustment';
import { LanguageService } from './language';

export interface AdjustmentDraft {
  type: PriceAdjustment['type'];
  amount: string;
}

export function adjustmentDrafts(adjustments: PriceAdjustment[] | undefined): AdjustmentDraft[] {
  return (adjustments ?? []).map(line => ({ type: line.type, amount: String(line.amount).replace(/^-/, '') }));
}

export function adjustmentRequest(draft: AdjustmentDraft): AdjustmentDraft {
  return { type: draft.type, amount: draft.type === 'DISCOUNT' ? '-' + draft.amount : draft.amount };
}

export function validAdjustment(draft: AdjustmentDraft): boolean {
  return /^\d{1,17}(?:\.\d{1,2})?$/.test(draft.amount);
}

@Component({
  selector: 'app-adjustment-editor',
  template: `
    @if (hint()) { <p class="hint">{{ i18n.t(hint()) }}</p> }
    @for (row of rows(); track $index; let index = $index) {
      <div class="adjustment-row">
        <label>{{ i18n.t('Adjustment type') }}
          <select [value]="row.type" [attr.aria-label]="i18n.t('Adjustment type') + ' · ' + (index + 1)"
            (change)="changeType(index, $any($event.target).value)">
            @for (type of types; track type) {
              <option [value]="type" [selected]="type === row.type">{{ i18n.t(labels[type]) }}</option>
            }
          </select>
        </label>
        <label>{{ i18n.t('Amount') }}
          <input type="text" inputmode="decimal" dir="ltr" [value]="row.amount" [attr.aria-label]="i18n.t('Amount') + ' · ' + (index + 1)"
            (input)="changeAmount(index, $any($event.target).value)">
        </label>
        <button class="secondary remove-adjustment" type="button" (click)="remove(index)"
          [attr.aria-label]="i18n.t('Remove') + ' ' + i18n.t(labels[row.type]) + ' · ' + (index + 1)">×</button>
      </div>
    } @empty {
      <p class="hint">{{ i18n.t('No price adjustments.') }}</p>
    }
    <button class="secondary" type="button" (click)="add()">+ {{ i18n.t('Add adjustment') }}</button>
  `,
  styles: `
    .hint { margin-block: 0 .75rem; color: var(--muted); }
    .adjustment-row { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, .8fr) auto; align-items: end; gap: .45rem; margin-bottom: .65rem; }
    label { min-width: 0; }
    .adjustment-row :is(input, select) { margin: .25rem 0 0; padding: .5rem; min-height: 42px; }
    .remove-adjustment { min-width: 42px; min-height: 42px; padding: 0; font-size: 1.15rem; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdjustmentEditor {
  readonly i18n = inject(LanguageService);
  readonly rows = input.required<readonly AdjustmentDraft[]>();
  readonly hint = input('');
  readonly rowsChange = output<AdjustmentDraft[]>();
  readonly types = ['DELIVERY_FEE', 'TAX', 'DISCOUNT'] as const;
  readonly labels = { DELIVERY_FEE: 'Shipping fee', TAX: 'Tax', DISCOUNT: 'Discount' };

  add(): void {
    this.rowsChange.emit([...this.rows(), { type: 'DISCOUNT', amount: '' }]);
  }

  remove(index: number): void {
    this.rowsChange.emit(this.rows().filter((_, position) => position !== index));
  }

  changeType(index: number, type: PriceAdjustment['type']): void {
    this.rowsChange.emit(this.rows().map((row, position) => position === index ? { ...row, type } : row));
  }

  changeAmount(index: number, amount: string): void {
    this.rowsChange.emit(this.rows().map((row, position) => position === index ? { ...row, amount: amount.trim() } : row));
  }
}
