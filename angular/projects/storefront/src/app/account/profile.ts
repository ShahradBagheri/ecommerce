import { BetaPayment } from '../checkout/beta-payment';
import { rialFormatter } from '../money';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { ProfileService } from './profile-service';
import { CustomerSession } from './customer-session';
import { OrderResponse, UserProfileResponse } from '../api-models';
import { Router, RouterLink } from '@angular/router';
import { StoreIcon } from '../store/store-icon';
import { deliveryDateLabel } from '@shared/delivery';
import en from '../locales/en/translation.json';
import fa from '../locales/fa/translation.json';
import fr from '../locales/fr/translation.json';
import es from '../locales/es/translation.json';

@Component({ selector: 'app-profile', imports: [BetaPayment, ReactiveFormsModule, RouterLink, StoreIcon], changeDetection: ChangeDetectionStrategy.OnPush, templateUrl: './profile.html', styleUrl: './profile.css' })
export class Profile {
  private readonly api = inject(ProfileService);
  private readonly session = inject(CustomerSession);
  private readonly router = inject(Router);
  readonly signingOut = this.session.signingOut;
  readonly previousNavIndex = this.rememberProfile();
  private rememberProfile(): number {
    try { const previous = sessionStorage.getItem('storefrontNavIndex'); sessionStorage.setItem('storefrontNavIndex', '3'); return previous !== null && /^[0-3]$/.test(previous) ? Number(previous) : 3; }
    catch { return 3; }
  }
  readonly language = document.documentElement.lang;
  readonly words = ({ en, fa, fr, es })[this.language as 'en' | 'fa' | 'fr' | 'es'] ?? fa;
  readonly copy = this.words.accountPage;
  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly message = signal('');
  readonly orders = signal<OrderResponse[]>([]);
  readonly form = inject(FormBuilder).nonNullable.group({ username: '', email: '', phoneNumber: '', address: '' });

  private readonly money = rialFormatter(this.language);

  constructor() { void this.load(); }

  updateOrder(updated: OrderResponse): void {
    this.orders.update(rows => rows.map(row => row.id === updated.id ? updated : row));
  }

  async signOut(): Promise<void> {
    if (this.signingOut()) return;
    this.message.set('');
    try {
      await firstValueFrom(this.session.signOut());
      await this.router.navigateByUrl('/login', { replaceUrl: true });
    } catch {
      this.message.set(this.copy.logoutError);
    }
  }

  private async load(): Promise<void> {
    this.form.disable();
    try {
      const { profile, orders } = await firstValueFrom(this.api.load());
      this.apply(profile);
      this.orders.set(orders ?? []);
    } catch { this.message.set(this.copy.loadError); }
    finally { this.form.enable(); this.loading.set(false); }
  }

  private apply(profile: UserProfileResponse): void {
    this.form.reset({ username: profile.username ?? '', email: profile.email ?? '', phoneNumber: profile.phoneNumber ?? '', address: profile.address ?? '' });
  }

  async submit(): Promise<void> {
    if (this.loading() || this.saving()) return;
    this.saving.set(true);
    this.message.set('');
    const values = this.form.getRawValue();
    try {
      this.apply(await firstValueFrom(this.api.save({ ...values, email: values.email || null, address: values.address || null })));
      this.message.set(this.copy.saveSuccess);
    } catch { this.message.set(this.copy.saveError); }
    finally { this.saving.set(false); }
  }

  price(total: number | string | null): string {
    return total === null || total === '' || !Number.isFinite(Number(total)) ? '—' : this.money(Number(total));
  }

  deliveryDate(value: string): string { return deliveryDateLabel(value, this.language); }

  date(value: string): string {
    if (!value) return '—';
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString(this.language);
  }
}
