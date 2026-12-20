import { ChangeDetectionStrategy, Component, inject, input, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AdminDropdown, DropdownOption } from './dropdown';
import { LanguageService } from './language';

export interface SaleItemForm {
  productVariantId: number;
  quantity: number;
  unitPrice: string;
}

export interface SaleVariant {
  id: number;
  name: string;
  productName: string;
}

export function validSaleItem(item: SaleItemForm): boolean {
  return !!item.productVariantId && Number.isSafeInteger(item.quantity) && item.quantity > 0 && /^\d+(?:\.\d+)?$/.test(item.unitPrice);
}

@Component({
  selector: 'app-sale-items-editor',
  imports: [AdminDropdown, DropdownOption, FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @for (item of items(); track $index; let index = $index) {
      @if (readonly()) {
        <div class="saved-item">
          <strong>{{ variantName(item.productVariantId) }}</strong>
          <bdi>{{ item.quantity }} × {{ item.unitPrice }}</bdi>
        </div>
      } @else {
        <div class="item-row">
          <label class="variant">{{ i18n.t('Variant') }}
            <app-dropdown [label]="i18n.t('Variant')" [ngModel]="item.productVariantId" [ngModelOptions]="{ standalone: true }"
              (ngModelChange)="item.productVariantId = $event">
              <app-dropdown-option [value]="0" disabled [label]="i18n.t('Select variant')" />
              @for (variant of variants(); track variant.id) {
                <app-dropdown-option [value]="variant.id" [label]="variantLabel(variant)" />
              }
            </app-dropdown>
          </label>
          <label>{{ i18n.t('Quantity') }}
            <input type="number" min="1" step="1" [name]="'quantity' + index" [ngModel]="item.quantity"
              [ngModelOptions]="{ standalone: true }" (ngModelChange)="item.quantity = $event" required>
          </label>
          <label>{{ i18n.t('Unit price') }}
            <input type="text" inputmode="decimal" dir="ltr" [name]="'price' + index" [ngModel]="item.unitPrice"
              [ngModelOptions]="{ standalone: true }" (ngModelChange)="item.unitPrice = $event" required>
          </label>
          <button type="button" class="secondary remove-item" [attr.aria-label]="i18n.t('Remove item') + ' ' + (index + 1)"
            (click)="remove(index)">×</button>
        </div>
      }
    } @empty {
      <p>{{ i18n.t('No items.') }}</p>
    }
    @if (!readonly()) {
      <button type="button" class="secondary" (click)="add()">+ {{ i18n.t('Add item') }}</button>
    }
  `,
  styles: `
    .item-row { display: grid; grid-template-columns: minmax(0, 2fr) minmax(0, .7fr) minmax(0, 1fr) auto; gap: .55rem; align-items: end; margin-bottom: .85rem; }
    label { min-width: 0; }
    .item-row :is(input, app-dropdown) { margin: .25rem 0 0; }
    .item-row input { min-height: 44px; padding: .5rem; }
    .remove-item { min-width: 42px; min-height: 44px; padding: 0; font-size: 1.15rem; }
    .saved-item { display: flex; flex-wrap: wrap; justify-content: space-between; gap: .5rem; padding: .65rem 0; border-top: 1px solid var(--line); }
    @media (max-width: 1100px) {
      .item-row { grid-template-columns: minmax(0, .7fr) minmax(0, 1fr) auto; }
      .variant { grid-column: 1 / -1; }
    }
  `,
})
export class SaleItemsEditor {
  readonly i18n = inject(LanguageService);
  readonly items = input.required<SaleItemForm[]>();
  readonly variants = input.required<SaleVariant[]>();
  readonly readonly = input(false);
  readonly itemsChange = output<SaleItemForm[]>();

  variantLabel(variant: SaleVariant): string {
    return `${variant.productName} — ${variant.name} (#${variant.id})`;
  }

  variantName(id: number): string {
    const variant = this.variants().find(row => row.id === id);
    return variant ? this.variantLabel(variant) : '#' + id;
  }

  add(): void {
    this.itemsChange.emit([...this.items(), { productVariantId: 0, quantity: 1, unitPrice: '' }]);
  }

  remove(index: number): void {
    this.itemsChange.emit(this.items().filter((_, position) => position !== index));
  }
}
