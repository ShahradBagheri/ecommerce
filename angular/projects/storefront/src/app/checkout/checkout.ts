import { ChangeDetectionStrategy, Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { API_BASE } from '@shared/api-base';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';
import { CartResponse, OrderResponse, UserProfileResponse } from '../api-models';
import { StoreIcon } from '../store/store-icon';
import en from '../locales/en/translation.json';
import es from '../locales/es/translation.json';
import fa from '../locales/fa/translation.json';
import fr from '../locales/fr/translation.json';

@Component({
  selector: 'app-checkout',
  imports: [ReactiveFormsModule, RouterLink, StoreIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './checkout.html',
  styleUrl: './checkout.css',
})
export class Checkout {
  private readonly http = inject(HttpClient);
  private readonly base = inject(API_BASE);
  private readonly destroyRef = inject(DestroyRef);
  readonly language = document.documentElement.lang || 'fa';
  readonly words = ({ en, es, fa, fr })[this.language as 'en' | 'es' | 'fa' | 'fr'] ?? fa;
  readonly copy = this.words.checkoutPage;
  private readonly numbers = new Intl.NumberFormat(this.language || 'fa', { maximumFractionDigits: 2 });
  readonly cart = signal<CartResponse | null>(null);
  readonly loading = signal(true);
  readonly checking = signal(false);
  readonly subtotal = computed(() => this.cart()?.items.reduce((sum, item) => sum + (item.pricePerUnit ?? 0) * item.quantity, 0) ?? 0);
  readonly status = signal('');
  readonly completed = signal(false);
  readonly fields = [
    { key: 'name', autocomplete: 'name' }, { key: 'email', autocomplete: 'email' },
    { key: 'address', autocomplete: 'street-address' }, { key: 'city', autocomplete: 'address-level2' },
    { key: 'zip', autocomplete: 'postal-code' },
  ] as const;
  readonly form = inject(FormBuilder).nonNullable.group({
    name: ['', Validators.required], email: ['', Validators.email], address: ['', Validators.required], city: ['', Validators.required], zip: ['', Validators.required],
    privacyPolicyAccepted: [false, Validators.requiredTrue],
  });

  constructor() {
    this.http.get<UserProfileResponse>(this.base + '/profile/me').pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: profile => {
        if (this.form.controls.name.pristine) this.form.controls.name.setValue(profile.username ?? '');
        if (this.form.controls.email.pristine) this.form.controls.email.setValue(profile.email ?? '');
        if (this.form.controls.address.pristine) this.form.controls.address.setValue(profile.address ?? '');
      },
      error: () => this.status.set(this.copy.profileError),
    });
    this.http.get<CartResponse>(this.base + '/cart/me').pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => this.loading.set(false)),
    ).subscribe({ next: cart => this.cart.set(cart), error: () => this.status.set(this.words.home.cartError) });
  }

  number(value: number): string {
    return this.numbers.format(value);
  }

  money(value: number): string {
    const currency = this.words.product.currencySymbol;
    return this.language === 'fa' ? this.number(value) + ' ' + currency : currency + this.number(value);
  }

  submit(): void {
    if (this.form.invalid || !this.cart()?.items.length || this.checking()) return;
    this.checking.set(true);
    this.status.set('');
    this.http.post<OrderResponse>(this.base + '/cart/me/checkout', this.form.getRawValue()).pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => this.checking.set(false)),
    ).subscribe({
      next: () => { this.completed.set(true); },
      error: () => this.status.set(this.copy.checkError),
    });
  }
}
