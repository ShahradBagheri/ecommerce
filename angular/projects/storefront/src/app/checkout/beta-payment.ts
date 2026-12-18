import { ChangeDetectionStrategy, Component, computed, effect, inject, input, output, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { API_BASE } from '@shared/api-base';
import { OrderResponse } from '../api-models';
import type en from '../locales/en/translation.json';

@Component({
  selector: 'app-beta-payment',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (order().paymentStatus; as state) {
      <strong role="status">{{ state === 'CANCELLED' ? copy().paymentCancelled : copy()[state] }}</strong>
      @if (order().paymentExpiresAt) {
        <p>{{ copy().remaining }} · <bdi>{{ countdown() }}</bdi></p>
        <div>
          @if (state === 'FAILED') {
            <button type="button" [disabled]="busy() || !seconds()" (click)="act('RETRY')">{{ copy().retryPayment }}</button>
          } @else {
            <button type="button" [disabled]="busy() || !seconds()" (click)="act('APPROVE')">{{ copy().approve }}</button>
            <button type="button" class="secondary" [disabled]="busy() || !seconds()" (click)="act('DECLINE')">{{ copy().decline }}</button>
          }
          <button type="button" class="secondary" [disabled]="busy()" (click)="act('CANCEL')">{{ copy().cancelOrder }}</button>
        </div>
      }
    } @else if (typeof order().simulatedPaymentTotal === 'number') {
      <strong>{{ copy().simulated }}</strong>
    }
    @if (failed()) { <p role="alert">{{ copy().paymentError }}</p> }
  `,
  styles: `
    :host { display: grid; width: 100%; gap: 10px; color: #245c76; }
    :host:empty { display: none; }
    div { display: flex; flex-wrap: wrap; gap: 8px; }
    button { flex: 1 1 145px; padding: 12px; border: 0; border-radius: 12px; background: #245c76; color: white; font-weight: 700; }
    button.secondary { background: #e4eff5; color: #19475e; }
    button:disabled { opacity: .55; }
    p { margin: 0; font-variant-numeric: tabular-nums; }
    [role=alert] { color: #a22d36; }
  `,
})
export class BetaPayment {
  private readonly http = inject(HttpClient);
  private readonly base = inject(API_BASE);
  readonly order = input.required<OrderResponse>();
  readonly copy = input.required<typeof en.checkoutPage>();
  readonly changed = output<OrderResponse>();
  readonly busy = signal(false);
  readonly failed = signal(false);
  readonly now = signal(Date.now());
  readonly seconds = computed(() => Math.max(0, Math.ceil((Date.parse(this.order().paymentExpiresAt ?? '') - this.now()) / 1000)));
  readonly countdown = computed(() => [Math.floor(this.seconds() / 60), this.seconds() % 60].map(n => String(n).padStart(2, '0')).join(':'));

  constructor() {
    effect(cleanup => {
      if (!this.order().paymentExpiresAt) return;
      let nextRefresh = 0;
      const timer = setInterval(() => {
        this.now.set(Date.now());
        if (!this.seconds() && this.now() >= nextRefresh) {
          nextRefresh = this.now() + 10000;
          void this.act('REFRESH');
        }
      }, 1000);
      cleanup(() => clearInterval(timer));
    });
  }

  async act(action: 'APPROVE' | 'DECLINE' | 'CANCEL' | 'RETRY' | 'REFRESH'): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true);
    this.failed.set(false);
    try {
      const url = this.base + '/order/me/' + this.order().id + '/beta-payment/' + action;
      this.changed.emit(await firstValueFrom(this.http.post<OrderResponse>(url, {})));
    } catch {
      this.failed.set(true);
    } finally {
      this.busy.set(false);
    }
  }
}
