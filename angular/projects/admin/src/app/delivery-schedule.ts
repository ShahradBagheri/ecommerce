import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NgTemplateOutlet } from '@angular/common';
import { firstValueFrom } from 'rxjs';
import { API_BASE } from '@shared/api-base';
import { DeliveryDay, DeliverySchedule, DeliverySettings } from '@shared/delivery';
import { LanguageService } from './language';
import { TableSkeleton } from './table-skeleton';

@Component({
  selector: 'app-delivery-schedule', imports: [FormsModule, NgTemplateOutlet, TableSkeleton],
  templateUrl: './delivery-schedule.html', styleUrl: './delivery-schedule.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DeliverySchedulePanel {
  readonly i18n = inject(LanguageService);
  private readonly http = inject(HttpClient);
  private readonly base = inject(API_BASE);
  readonly settings = signal<DeliverySettings | null>(null);
  readonly loading = signal(true);
  readonly busy = signal(false);
  readonly saved = signal(false);
  readonly error = signal('');
  readonly weekdays: Record<string, string> = { MONDAY:'Monday', TUESDAY:'Tuesday', WEDNESDAY:'Wednesday', THURSDAY:'Thursday', FRIDAY:'Friday', SATURDAY:'Saturday', SUNDAY:'Sunday' };
  newDate = '';
  constructor() { void this.load(); }
  async load(): Promise<void> {
    this.loading.set(true); this.error.set('');
    try { this.setSettings(await firstValueFrom(this.http.get<DeliverySettings>(this.base + '/admin/delivery-schedule/load'))); }
    catch { this.error.set('Could not load delivery schedule.'); }
    finally { this.loading.set(false); }
  }
  private setSettings(settings: DeliverySettings): void {
    for (const day of [...settings.schedule.weekly, ...settings.schedule.overrides]) {
      day.slots = day.slots.map(slot => ({ start: slot.start.slice(0,5), end: slot.end.slice(0,5) }));
    }
    this.settings.set(settings);
  }
  addSlot(day: DeliveryDay): void {
    const start = day.slots.at(-1)?.end ?? '09:00';
    const [hour, minute] = start.split(':').map(Number);
    const end = hour < 23 ? String(hour + 1).padStart(2,'0') + ':' + String(minute).padStart(2,'0') : '23:59';
    day.slots.push(start < end ? { start, end } : { start: '09:00', end: '10:00' });
  }
  addOverride(schedule: DeliverySchedule): void {
    if (!this.newDate || schedule.overrides.some(day => day.date === this.newDate)) return;
    schedule.overrides.push({ date: this.newDate, enabled: false, slots: [] });
    schedule.overrides.sort((a,b) => a.date.localeCompare(b.date)); this.newDate = '';
  }
  valid(schedule: DeliverySchedule): boolean {
    const time = /^([01]\d|2[0-3]):[0-5]\d$/;
    return new Set(schedule.overrides.map(day => day.date)).size === schedule.overrides.length &&
      schedule.overrides.every(day => /^\d{4}-\d{2}-\d{2}$/.test(day.date)) &&
      [...schedule.weekly, ...schedule.overrides].every(day => {
        const sorted = [...day.slots].sort((a,b) => a.start.localeCompare(b.start));
        return (!day.enabled || sorted.length > 0) && sorted.every((slot,i) =>
          time.test(slot.start) && time.test(slot.end) && slot.start < slot.end && (!i || sorted[i-1].end <= slot.start));
      });
  }
  async save(): Promise<void> {
    const settings = this.settings();
    if (!settings || !this.valid(settings.schedule) || this.busy()) return;
    this.busy.set(true); this.saved.set(false); this.error.set('');
    try {
      this.setSettings(await firstValueFrom(this.http.put<DeliverySettings>(this.base + '/admin/delivery-schedule/update', settings.schedule)));
      this.saved.set(true);
    } catch (error) { this.error.set(error instanceof HttpErrorResponse && error.error?.message || 'Could not save delivery schedule.'); }
    finally { this.busy.set(false); }
  }
}
