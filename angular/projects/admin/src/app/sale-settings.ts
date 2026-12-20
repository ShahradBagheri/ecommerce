import { requestError } from './request-error';
import { HttpClient } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { API_BASE } from '@shared/api-base';
import { LanguageService } from './language';
import { TableSkeleton } from './table-skeleton';

interface Settings {
  shipping: { enabled: boolean; amount: number | null };
  tax: { enabled: boolean; percentage: number | null };
}

@Component({
  selector: 'app-sale-settings', imports: [FormsModule, TableSkeleton],
  templateUrl: './sale-settings.html', changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SaleSettings {
  readonly i18n = inject(LanguageService);
  private readonly http = inject(HttpClient);
  private readonly base = inject(API_BASE);
  readonly loading = signal(true);
  readonly busy = signal(false);
  readonly saved = signal(false);
  readonly error = signal('');
  readonly settings = signal<Settings | null>(null);

  constructor() { void this.load(); }

  async load(): Promise<void> {
    this.loading.set(true); this.error.set('');
    try { this.settings.set(await firstValueFrom(this.http.get<Settings>(this.base + '/admin/sale-settings/load'))); }
    catch { this.error.set('Could not load sales settings.'); }
    finally { this.loading.set(false); }
  }

  valid(settings: Settings): boolean {
    const validNumber = (value: number | null, max: number) =>
      value !== null && Number.isFinite(value) && value >= 0 && value <= max &&
      Number(value.toFixed(2)) === value;
    return validNumber(settings.shipping.amount, Number.MAX_SAFE_INTEGER / 100) &&
      validNumber(settings.tax.percentage, 100);
  }

  async save(): Promise<void> {
    const settings = this.settings();
    if (!settings || !this.valid(settings) || this.busy()) return;
    this.busy.set(true); this.error.set(''); this.saved.set(false);
    try {
      this.settings.set(await firstValueFrom(this.http.put<Settings>(this.base + '/admin/sale-settings/update', settings)));
      this.saved.set(true);
    } catch (error) { this.error.set(requestError(error, 'Could not save sales settings.')); }
    finally { this.busy.set(false); }
  }
}
