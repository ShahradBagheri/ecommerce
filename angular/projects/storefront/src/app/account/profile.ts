import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { ProfileService } from './profile-service';
import { OrderResponse, UserProfileResponse } from '../api-models';

@Component({ selector: 'app-profile', imports: [ReactiveFormsModule], changeDetection: ChangeDetectionStrategy.OnPush, templateUrl: './profile.html' })
export class Profile {
  private readonly api = inject(ProfileService);
  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly message = signal('');
  readonly orders = signal<OrderResponse[]>([]);
  readonly form = inject(FormBuilder).nonNullable.group({ username: '', email: '', phoneNumber: '', address: '' });

  constructor() { void this.load(); }

  private async load(): Promise<void> {
    this.form.disable();
    try {
      const { profile, orders } = await firstValueFrom(this.api.load());
      this.apply(profile);
      this.orders.set(orders ?? []);
    } catch { this.message.set('We could not load your profile right now. Please try again later.'); }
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
      this.message.set('Your profile was updated successfully.');
    } catch { this.message.set('Your profile could not be updated. Please check your details and try again.'); }
    finally { this.saving.set(false); }
  }

  price(total: number | string | null): string {
    return total === '' || !Number.isFinite(Number(total)) ? '—' : '$' + Number(total ?? 0).toFixed(2);
  }

  date(value: string): string {
    if (!value) return '—';
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString();
  }
}
