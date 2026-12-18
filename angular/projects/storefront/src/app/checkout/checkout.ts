import { BetaPayment } from './beta-payment';
import { rialFormatter } from '../money';
import { ChangeDetectionStrategy, Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { API_BASE } from '@shared/api-base';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize, interval } from 'rxjs';
import { DeliveryMap, DeliveryPoint } from '@shared/delivery-map';
import { DeliveryAvailability, AvailableSlot, deliveryDateLabel, timeSlotLabel } from '@shared/delivery';
import { CartResponse, CheckoutQuote, SaleTotals, OrderResponse, UserProfileResponse } from '../api-models';
import { StoreIcon } from '../store/store-icon';
import en from '../locales/en/translation.json';
import es from '../locales/es/translation.json';
import fa from '../locales/fa/translation.json';
import fr from '../locales/fr/translation.json';

@Component({
  selector: 'app-checkout',
  imports: [BetaPayment, ReactiveFormsModule, RouterLink, StoreIcon, DeliveryMap],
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
  readonly totals = signal<SaleTotals | null>(null);
  readonly status = signal('');
  readonly placedOrder = signal<OrderResponse | null>(null);
  readonly location = signal<DeliveryPoint | null>(null);
  readonly locationValid = computed(() => {
    const point = this.location();
    return !!point && Number.isFinite(point.latitude) && Math.abs(point.latitude) <= 90 &&
      Number.isFinite(point.longitude) && Math.abs(point.longitude) <= 180;
  });
  readonly availability = signal<DeliveryAvailability | null>(null);
  readonly availabilityLoading = signal(true);
  readonly availabilityError = signal(false);
  readonly now = signal(Date.now());
  readonly deliveryDate = signal('');
  readonly slotKey = signal('');
  readonly dates = computed(() => (this.availability()?.dates ?? []).map(day => ({
    ...day, slots: day.slots.filter(slot => Date.parse(slot.expiresAt) > this.now()),
  })).filter(day => day.slots.length));
  readonly slots = computed(() => this.dates().find(day => day.date === this.deliveryDate())?.slots ?? []);
  readonly selectedSlot = computed(() => this.slots().find(slot => this.key(slot) === this.slotKey()));
  readonly dateLabel = (date: string) => deliveryDateLabel(date, this.language);
  readonly slotLabel = timeSlotLabel;
  readonly key = (slot: AvailableSlot) => slot.start + '/' + slot.end;
  chooseDate(date: string): void { this.deliveryDate.set(date); this.slotKey.set(''); }
  loadAvailability(): void {
    this.availabilityLoading.set(true); this.availabilityError.set(false);
    this.http.get<DeliveryAvailability>(this.base + '/delivery/availability').pipe(
      takeUntilDestroyed(this.destroyRef), finalize(() => this.availabilityLoading.set(false)),
    ).subscribe({
      next: availability => {
        this.now.set(Date.now()); this.availability.set(availability);
        if (!this.dates().some(day => day.date === this.deliveryDate())) this.chooseDate('');
        else if (!this.selectedSlot()) this.slotKey.set('');
      },
      error: () => { this.availability.set(null); this.availabilityError.set(true); },
    });
  }
  readonly fields = [
    { key: 'name', autocomplete: 'name' }, { key: 'email', autocomplete: 'email' },
    { key: 'address', autocomplete: 'street-address' }, { key: 'city', autocomplete: 'address-level2' },
    { key: 'zip', autocomplete: 'postal-code' },
  ] as const;
  readonly form = inject(FormBuilder).nonNullable.group({
    name: ['', Validators.required], email: ['', Validators.email], address: ['', Validators.required], city: ['', Validators.required], zip: ['', Validators.required],
    privacyPolicyAccepted: [false, Validators.requiredTrue],
  });

  get nextStep(): { target: string; label: string } | null {
    if (this.loading() || this.availabilityLoading() || this.checking()) return null;
    if (!this.cart()?.items.length || !this.totals()) return { target: 'summary', label: this.cart() ? this.words.cart.empty : this.words.home.cartError };
    const field = this.fields.find(({ key }) => this.form.controls[key].invalid);
    if (field) return {
      target: field.key,
      label: field.key === 'email' ? this.copy.invalidEmail : this.copy.complete + ' · ' + this.copy[field.key],
    };
    if (!this.locationValid()) return { target: 'location', label: this.copy.markLocation };
    if (this.availabilityError()) return { target: 'schedule', label: this.copy.scheduleError };
    if (!this.dates().length) return { target: 'schedule', label: this.copy.noDeliveryDates };
    if (!this.slots().length) return { target: 'date', label: this.copy.chooseDate };
    if (!this.selectedSlot()) return { target: 'time', label: this.copy.chooseSlot };
    if (!this.form.controls.privacyPolicyAccepted.valid) return { target: 'privacy', label: this.copy.acceptPolicy };
    return null;
  }

  focusStep(target: string): void {
    const field = document.getElementById('checkout-' + target);
    field?.focus({ preventScroll: true });
    field?.scrollIntoView({ block: 'center' });
  }

  constructor() {
    this.loadAvailability();
    interval(15000).pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => this.now.set(Date.now()));
    this.http.get<UserProfileResponse>(this.base + '/profile/me').pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: profile => {
        if (this.form.controls.name.pristine) this.form.controls.name.setValue(profile.username ?? '');
        if (this.form.controls.email.pristine) this.form.controls.email.setValue(profile.email ?? '');
        if (this.form.controls.address.pristine) this.form.controls.address.setValue(profile.address ?? '');
      },
      error: () => this.status.set(this.copy.profileError),
    });
    this.loadQuote();
  }

  private loadQuote(): void {
    this.loading.set(true);
    this.http.get<CheckoutQuote>(this.base + '/cart/me/checkout-quote').pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => this.loading.set(false)),
    ).subscribe({ next: quote => { this.cart.set(quote.cart); this.totals.set(quote.totals); }, error: () => { this.totals.set(null); this.status.set(this.words.home.cartError); } });
  }

  number(value: number): string {
    return this.numbers.format(value);
  }

  readonly money = rialFormatter(this.language);

  submit(): void {
    this.now.set(Date.now());
    const point = this.location(), slot = this.selectedSlot(), totals = this.totals();
    if (this.placedOrder() || this.loading() || this.form.invalid || !this.cart()?.items.length || !totals || this.checking() || this.availabilityLoading() || !point || !this.locationValid() || !slot) return;
    this.checking.set(true);
    this.status.set('');
    this.http.post<OrderResponse>(this.base + '/cart/me/checkout', { ...this.form.getRawValue(), simulatedPaymentTotal: totals.totalPrice, deliveryLatitude: point.latitude, deliveryLongitude: point.longitude,
      deliveryDate: this.deliveryDate(), deliveryStart: slot.start, deliveryEnd: slot.end }).pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => this.checking.set(false)),
    ).subscribe({
      next: order => { this.placedOrder.set(order); document.querySelector<HTMLElement>('.checkout-header a')?.focus(); },
      error: () => { this.status.set(this.copy.checkError); this.loadAvailability(); this.loadQuote(); },
    });
  }
}
