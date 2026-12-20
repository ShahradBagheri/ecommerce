import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { LanguageService } from './language';

export interface CustomerContact {
  username: string;
  phoneNumber: string;
}

@Component({
  selector: 'app-customer-contact',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (customer(); as contact) {
      <strong><bdi>{{ contact.username }}</bdi></strong>
      <span class="phone"><bdi dir="ltr">{{ contact.phoneNumber }}</bdi></span>
    } @else if (customerId()) {
      <span>{{ i18n.t('Customer ID') }} {{ customerId() }}</span>
    } @else {
      <span>—</span>
    }
  `,
  styles: `
    :host { display: grid; gap: .1rem; overflow-wrap: anywhere; }
    .phone { color: var(--muted); font-size: .875rem; }
  `,
})
export class CustomerContactView {
  readonly i18n = inject(LanguageService);
  readonly customer = input<CustomerContact | null>();
  readonly customerId = input<number | null>();
}
