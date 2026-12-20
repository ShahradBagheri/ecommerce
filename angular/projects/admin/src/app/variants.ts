import { requestError } from './request-error';
import { AdminDropdown, DropdownOption } from './dropdown';
import { RowActions } from './row-actions';
import { HttpClient, HttpParams } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Subject, debounceTime, firstValueFrom } from 'rxjs';
import { API_BASE } from '@shared/api-base';
import { LanguageService } from './language';
import { SortHeader } from './sort-header';
import { TableFilter } from './table-filter';
import { TableSkeleton } from './table-skeleton';
interface Option { id: number; name: string }
interface Variant { id: number; name: string; productId: number; productName: string; amount: number | string; unitId: number; baseUnitAmount: number | string }
interface Page<T> { content: T[]; totalElements: number; totalPages: number }
@Component({ selector: 'app-variants', imports: [AdminDropdown, DropdownOption, FormsModule, RouterLink, SortHeader, TableFilter, TableSkeleton, RowActions], templateUrl: './variants.html', changeDetection: ChangeDetectionStrategy.OnPush })
export class Variants {
  readonly i18n = inject(LanguageService); private readonly http = inject(HttpClient); private readonly base = inject(API_BASE);
  readonly rows = signal<Variant[]>([]); readonly products = signal<Option[]>([]); readonly units = signal<Option[]>([]);
  readonly loading = signal(true); readonly busy = signal(false); readonly open = signal(false); readonly error = signal(''); readonly optionsError = signal('');
  readonly page = signal(0); readonly total = signal(0); readonly totalPages = signal(0); readonly sortField = signal(''); readonly sortDirection = signal<'asc' | 'desc'>('asc');
  filters = { name:'', productName:'', amount:'', unitId:'', baseUnitAmount:'' }; editing: Variant | null = null;
  form = { name:'', productId:0, amount:'', unitId:0, baseUnitAmount:'' }; private requestId = 0; private readonly changes = new Subject<void>();
  constructor() { this.changes.pipe(debounceTime(400), takeUntilDestroyed()).subscribe(() => { void this.load(); }); void this.loadOptions(); void this.load(); }
  async loadOptions(): Promise<void> { this.optionsError.set(''); try { const [products, units] = await Promise.all(['product','unit'].map(path => firstValueFrom(this.http.get<Option[]>(`${this.base}/${path}/all`)))); this.products.set(products); this.units.set(units); } catch { this.optionsError.set('Could not load product and unit options.'); } }
  async load(): Promise<void> { const id = ++this.requestId; this.loading.set(true); this.error.set(''); let params = new HttpParams().set('page', this.page()).set('size',20); for (const [key,value] of Object.entries(this.filters)) if (value) params = params.set(key,value); if (this.sortField()) params = params.append('sort',`${this.sortField()},${this.sortDirection()}`).append('sort','id,asc');
    try { const result = await firstValueFrom(this.http.get<Page<Variant>>(`${this.base}/product-variant/search`,{params})); if (id === this.requestId) { this.rows.set(result.content); this.total.set(result.totalElements); this.totalPages.set(result.totalPages); } } catch { if (id === this.requestId) this.error.set('Could not load variants.'); } finally { if (id === this.requestId) this.loading.set(false); }
  }
  filterChanged(key: keyof Variants['filters'], value: string): void { this.filters[key] = value; this.page.set(0); this.requestId++; this.changes.next(); }
  sortBy(field: string): void { this.sortDirection.set(this.sortField() === field && this.sortDirection() === 'asc' ? 'desc' : 'asc'); this.sortField.set(field); this.page.set(0); this.requestId++; this.changes.next(); }
  sortState(field: string): '' | 'asc' | 'desc' { return this.sortField() === field ? this.sortDirection() : ''; }
  ariaSort(field: string): 'ascending' | 'descending' | null { return this.sortField() === field ? (this.sortDirection() === 'asc' ? 'ascending' : 'descending') : null; }
  options(rows: Option[]): {value:string; label:string}[] { return rows.map(row => ({value:String(row.id),label:row.name})); }
  unitName(id: number): string { return this.units().find(unit => unit.id === id)?.name ?? '—'; }
  changePage(delta: number): void { const next = this.page() + delta; if (next >= 0 && next < this.totalPages()) { this.page.set(next); void this.load(); } }
  edit(row?: Variant): void { this.editing = row ?? null; this.form = row ? { name:row.name ?? '', productId:row.productId, amount:String(row.amount), unitId:row.unitId, baseUnitAmount:String(row.baseUnitAmount) } : { name:'',productId:0,amount:'',unitId:0,baseUnitAmount:'' }; this.open.set(true); }
  async save(): Promise<void> { if (this.busy() || !this.form.productId || !this.form.unitId || !(Number(this.form.amount) > 0) || !(Number(this.form.baseUnitAmount) > 0)) return; const body = { ...this.form, name:this.form.name.trim(), ...(this.editing ? {id:this.editing.id} : {}) }; this.busy.set(true); this.error.set('');
    try { await firstValueFrom(this.editing ? this.http.put(`${this.base}/admin/product-variant/update`,body) : this.http.post(`${this.base}/admin/product-variant/save`,body)); this.open.set(false); await this.load(); } catch (error) { this.error.set(requestError(error, 'Could not save variant.')); } finally { this.busy.set(false); }
  }
  async remove(id: number): Promise<void> { if (this.busy() || !confirm(this.i18n.t('Delete this variant?'))) return; this.busy.set(true); this.error.set(''); try { await firstValueFrom(this.http.delete(`${this.base}/admin/product-variant/${id}`,{responseType:'text'})); if (this.rows().length === 1 && this.page() > 0) this.page.update(value => value - 1); await this.load(); } catch (error) { this.error.set(requestError(error, 'Could not delete variant.')); } finally { this.busy.set(false); } }
}
