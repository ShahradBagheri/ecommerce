import { LanguageService } from './language';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { HttpClient, HttpParams } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { API_BASE } from '@shared/api-base';

interface DashboardOrder { id: number; orderNumber: string; orderDate: string; status: string }
interface DashboardInvoice { status: string }
interface ProductPage { totalElements: number }
const dayMs = 86400000;
const persianParts = new Intl.DateTimeFormat('en-US-u-ca-persian-nu-latn', { year: 'numeric', month: 'numeric', day: 'numeric', timeZone: 'UTC' });
function parts(date: Date, persian: boolean): { year: number; month: number; day: number } {
  if (!persian) return { year: date.getUTCFullYear(), month: date.getUTCMonth() + 1, day: date.getUTCDate() };
  const values = persianParts.formatToParts(date);
  return { year: Number(values.find(p => p.type === 'year')?.value), month: Number(values.find(p => p.type === 'month')?.value), day: Number(values.find(p => p.type === 'day')?.value) };
}
function startOfMonth(date: Date, persian: boolean): Date { return new Date(date.getTime() - (parts(date, persian).day - 1) * dayMs); }
const holidays: Record<string, [string, string]> = {
  '1-1': ['Nowruz', 'نوروز'], '1-2': ['Nowruz', 'نوروز'], '1-3': ['Nowruz', 'نوروز'], '1-4': ['Nowruz', 'نوروز'],
  '1-12': ['Islamic Republic Day', 'روز جمهوری اسلامی'], '1-13': ['Nature Day', 'روز طبیعت'],
  '3-14': ["Anniversary of Imam Khomeini’s death", 'رحلت امام خمینی'], '3-15': ['15 Khordad uprising', 'قیام ۱۵ خرداد'],
  '11-22': ['Islamic Revolution Day', 'پیروزی انقلاب اسلامی'], '12-29': ['Oil Nationalization Day', 'ملی شدن صنعت نفت']
};
@Component({ selector: 'app-dashboard', imports: [RouterLink], templateUrl: './dashboard.html', changeDetection: ChangeDetectionStrategy.OnPush })
export class Dashboard {
  readonly i18n = inject(LanguageService);
  private readonly http = inject(HttpClient);
  private readonly base = inject(API_BASE);
  readonly orders = signal<DashboardOrder[] | null>(null);
  readonly invoices = signal<DashboardInvoice[] | null>(null);
  readonly productCount = signal<number | null>(null);
  readonly ordersState = signal<'loading' | 'ready' | 'error'>('loading');
  readonly invoicesState = signal<'loading' | 'ready' | 'error'>('loading');
  readonly productsState = signal<'loading' | 'ready' | 'error'>('loading');
  readonly pendingOrders = computed(() => this.orders()?.filter(order => order.status === 'PENDING').length ?? 0);
  readonly overdueInvoices = computed(() => this.invoices()?.filter(invoice => invoice.status === 'OVERDUE').length ?? 0);
  readonly recentOrders = computed(() => (this.orders() ?? []).slice().sort((a, b) => String(b.orderDate ?? '').localeCompare(String(a.orderDate ?? '')) || b.id - a.id).slice(0, 4));
  constructor() { void this.loadDashboard(); }
  async loadDashboard(): Promise<void> {
    this.ordersState.set('loading'); this.invoicesState.set('loading'); this.productsState.set('loading');
    const orders = firstValueFrom(this.http.get<DashboardOrder[]>(`${this.base}/admin/order/all`)).then(rows => { this.orders.set(rows); this.ordersState.set('ready'); }).catch(() => this.ordersState.set('error'));
    const invoices = firstValueFrom(this.http.get<DashboardInvoice[]>(`${this.base}/admin/invoice/all`)).then(rows => { this.invoices.set(rows); this.invoicesState.set('ready'); }).catch(() => this.invoicesState.set('error'));
    const params = new HttpParams().set('page', 0).set('size', 1);
    const products = firstValueFrom(this.http.get<ProductPage>(`${this.base}/product/search`, { params })).then(page => { this.productCount.set(page.totalElements); this.productsState.set('ready'); }).catch(() => this.productsState.set('error'));
    await Promise.all([orders, invoices, products]);
  }
  count(value: number): string { return new Intl.NumberFormat(this.persian() ? 'fa-IR' : 'en-US').format(value); }
  orderDate(value: string): string {
    if (!value) return '';
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? '' : new Intl.DateTimeFormat(this.persian() ? 'fa-IR' : 'en-US', { year: 'numeric', month: 'short', day: 'numeric' }).format(date);
  }
  readonly persian = computed(() => this.i18n.language() === 'fa');
  readonly month = signal(this.localToday());
  readonly weekdays = computed(() => this.persian() ? ['ش', 'ی', 'د', 'س', 'چ', 'پ', 'ج'] : ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa']);
  readonly monthLabel = computed(() => new Intl.DateTimeFormat(this.persian() ? 'fa-IR-u-ca-persian' : 'en-US', { year: 'numeric', month: 'long', timeZone: 'UTC' }).format(this.month()));
  readonly days = computed(() => {
    const start = startOfMonth(this.month(), this.persian());
    const current = parts(start, this.persian());
    const offset = this.persian() ? (start.getUTCDay() + 1) % 7 : start.getUTCDay();
    const today = this.localToday().toISOString().slice(0, 10);
    const number = new Intl.NumberFormat(this.persian() ? 'fa-IR' : 'en-US');
    return Array.from({ length: 42 }, (_, index) => {
      const date = new Date(start.getTime() + (index - offset) * dayMs);
      const value = parts(date, this.persian());
      const solar = parts(date, true);
      const holiday = holidays[`${solar.month}-${solar.day}`];
      const friday = date.getUTCDay() === 5;
      const holidayName = holiday?.[this.persian() ? 1 : 0] ?? (friday ? (this.persian() ? 'تعطیلی جمعه' : 'Friday holiday') : '');
      const iso = date.toISOString().slice(0, 10);
      const label = new Intl.DateTimeFormat(this.persian() ? 'fa-IR-u-ca-persian' : 'en-US', { dateStyle: 'full', timeZone: 'UTC' }).format(date);
      return { iso, day: number.format(value.day), inMonth: value.month === current.month && value.year === current.year, today: iso === today, holiday: !!holidayName, label: holidayName ? `${label} — ${holidayName}` : label, holidayName };
    });
  });
  get today(): string { return new Intl.DateTimeFormat(this.persian() ? 'fa-IR' : 'en', { weekday: 'long', month: 'long', day: 'numeric' }).format(new Date()); }
  moveMonth(direction: number): void { const start = startOfMonth(this.month(), this.persian()); this.month.set(startOfMonth(new Date(start.getTime() + (direction < 0 ? -1 : 32) * dayMs), this.persian())); }
  goToday(): void { this.month.set(this.localToday()); }
  private localToday(): Date { const now = new Date(); return new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())); }
}
