import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { OrderDelivery } from '@shared/delivery';
import { DeliveryMap } from '@shared/delivery-map';
import { PriceAdjustment } from '@shared/price-adjustment';
import { LanguageService } from './language';

@Component({
  selector: 'app-order-details',
  imports: [DeliveryMap],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (subtotal() !== null || adjustments()?.length) {
      <section class="card reference-card">
        <h2>{{ i18n.t(pricingTitle()) }}</h2>
        <dl>
          @if (subtotal() !== null) {
            <dt>{{ i18n.t('Subtotal') }}</dt><dd><bdi>{{ amount(subtotal()) }}</bdi></dd>
          }
          @for (line of adjustments(); track $index) {
            <dt>{{ i18n.t(labels[line.type]) }}</dt>
            <dd><bdi>{{ amount(line.amount, true) }}</bdi></dd>
          }
          @if (total() !== null) {
            <dt><strong>{{ i18n.t('Total') }}</strong></dt><dd><strong><bdi>{{ amount(total()) }}</bdi></strong></dd>
          }
        </dl>
      </section>
    }
    @if (delivery(); as details) {
      @if (details.deliveryName || details.deliveryEmail || address() || details.deliveryDate || point()) {
        <section class="card reference-card">
          <h2>{{ i18n.t('Delivery details') }}</h2>
          @if (details.deliveryName) { <p>{{ details.deliveryName }}</p> }
          @if (address(); as addressText) { <p>{{ addressText }}</p> }
          @if (details.deliveryEmail) { <p><bdi>{{ details.deliveryEmail }}</bdi></p> }
          @if (details.deliveryDate) {
            <p><bdi>{{ details.deliveryDate }}
              @if (details.deliveryStart && details.deliveryEnd) {
                · {{ details.deliveryStart.slice(0, 5) }} – {{ details.deliveryEnd.slice(0, 5) }}
              }
              @if (details.deliveryTimezone) { · {{ details.deliveryTimezone }} }
            </bdi></p>
          }
          @if (point(); as location) {
            <app-delivery-map [point]="location" [readonly]="true" [label]="i18n.t('Delivery location map')"
              [mapErrorLabel]="i18n.t('Map tiles could not load. Check your connection.')" />
          }
        </section>
      }
    }
  `,
  styles: `
    :host { display: grid; gap: 1rem; min-width: 0; }
    :host(:empty) { display: none; }
    section { padding: clamp(1rem, 2.4vw, 1.5rem); }
    h2 { margin: 0 0 .65rem; }
    dl { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: .5rem 1rem; max-width: 24rem; }
    dd { margin: 0; text-align: end; }
    p { overflow-wrap: anywhere; }
  `,
})
export class OrderDetails {
  readonly i18n = inject(LanguageService);
  readonly delivery = input<OrderDelivery | null>();
  readonly adjustments = input<PriceAdjustment[]>();
  readonly subtotal = input<number | string | null>(null);
  readonly total = input<number | string | null>(null);
  readonly pricingTitle = input('Price breakdown');
  readonly labels = { DELIVERY_FEE: 'Shipping fee', TAX: 'Tax', DISCOUNT: 'Discount' };

  readonly address = computed(() => {
    const details = this.delivery();
    return [details?.deliveryAddress, details?.deliveryCity, details?.deliveryPostalCode].filter(Boolean).join(', ');
  });

  readonly point = computed(() => {
    const details = this.delivery();
    return details?.deliveryLatitude == null || details.deliveryLongitude == null ? null
      : { latitude: Number(details.deliveryLatitude), longitude: Number(details.deliveryLongitude) };
  });

  amount(value: number | string | null, signed = false): string {
    return new Intl.NumberFormat(this.i18n.language() === 'fa' ? 'fa-IR' : 'en-US', {
      maximumFractionDigits: 2,
      signDisplay: signed ? 'exceptZero' : 'auto',
    }).format(Number(value));
  }
}
