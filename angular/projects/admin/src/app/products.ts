import { requestError } from './request-error';
import { AdminDropdown, DropdownOption } from './dropdown';
import { RowActions } from './row-actions';
import { SortHeader } from './sort-header';
import { HttpClient, HttpParams } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Subject, debounceTime, firstValueFrom } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { TableFilter } from './table-filter';
import { API_BASE } from '@shared/api-base';
import { LanguageService } from './language';
import { TableSkeleton } from './table-skeleton';
import { RichDescription } from './rich-description';
import { hasDescriptionText, plainDescriptionHtml } from '@shared/rich-description';
interface Option { id: number; name: string; categoryId?: number; shortName?: string }
interface Product { id: number; name: string; description: string; descriptionHtml?: string; brandId?: number; imageUrl: string; baseUnitId: number; subCategoryId: number; productStockType: 'SHARED' | 'VARIANT'; priority: number }
interface Page<T> { content: T[]; totalElements: number; totalPages: number }
type ProductFields = Omit<Product, 'id' | 'imageUrl' | 'descriptionHtml'>;
@Component({ selector: 'app-products', imports: [AdminDropdown, DropdownOption, FormsModule, RouterLink, TableSkeleton, TableFilter, SortHeader, RowActions, RichDescription], templateUrl: './products.html', changeDetection: ChangeDetectionStrategy.OnPush })
export class Products {
  readonly i18n = inject(LanguageService); private readonly http = inject(HttpClient); private readonly base = inject(API_BASE);
  readonly rows = signal<Product[]>([]); readonly categories = signal<Option[]>([]); readonly subcategories = signal<Option[]>([]); readonly units = signal<Option[]>([]); readonly brands = signal<Option[]>([]);
  readonly loading = signal(true); readonly busy = signal(false); readonly open = signal(false); readonly error = signal('');
  readonly page = signal(0); readonly totalPages = signal(0); readonly total = signal(0); private requestId = 0;
  filters = { productName:'', categoryId:'', subcategoryId:'', unitId:'', productStockType:'' };
  readonly sortField = signal(''); readonly sortDirection = signal<'asc' | 'desc'>('asc');
  editing: Product | null = null; form: ProductFields = this.emptyForm(); file: File | null = null;
  private readonly filterChanges = new Subject<void>();
  constructor() { this.filterChanges.pipe(debounceTime(400), takeUntilDestroyed()).subscribe(() => { void this.load(); }); void this.loadOptions(); void this.load(); }
  hasFilters(): boolean { return Object.values(this.filters).some(value => !!value); }
  clearFilters(): void { this.filters = { productName:'', categoryId:'', subcategoryId:'', unitId:'', productStockType:'' }; this.page.set(0); void this.load(); }
  filterChanged(key: keyof Products['filters'], value: string): void { this.filters[key] = value; this.page.set(0); this.requestId++; this.filterChanges.next(); }
  sortBy(field: string): void { this.sortDirection.set(this.sortField() === field && this.sortDirection() === 'asc' ? 'desc' : 'asc'); this.sortField.set(field); this.page.set(0); this.requestId++; this.filterChanges.next(); }
  sortState(field: string): '' | 'asc' | 'desc' { return this.sortField() === field ? this.sortDirection() : ''; }
  ariaSort(field: string): 'ascending' | 'descending' | null { return this.sortField() === field ? (this.sortDirection() === 'asc' ? 'ascending' : 'descending') : null; }
  options(rows: Option[]): { value: string; label: string }[] { return rows.map(row => ({ value: String(row.id), label: row.name })); }
  stockOptions(): { value: string; label: string }[] { return [{ value:'SHARED', label:this.i18n.t('Shared') }, { value:'VARIANT', label:this.i18n.t('Variant') }]; }
  private emptyForm(): ProductFields { return { name:'', description:'', brandId:0, baseUnitId:0, subCategoryId:0, productStockType:'SHARED', priority:0 }; }
  async loadOptions(): Promise<void> { try { const [c,s,u,b] = await Promise.all(['category','subcategory','unit','brand'].map(path => firstValueFrom(this.http.get<Option[]>(`${this.base}/${path}/all`)))); this.categories.set(c); this.subcategories.set(s); this.units.set(u); this.brands.set(b); } catch { this.error.set('Could not load catalog options.'); } }
  async load(): Promise<void> { const id = ++this.requestId; this.loading.set(true); this.error.set(''); let params = new HttpParams().set('page', this.page()).set('size', 20); for (const [key,value] of Object.entries(this.filters)) if (value) params = params.set(key,value); if (this.sortField()) { params = params.append('sort', `${this.sortField()},${this.sortDirection()}`).append('sort', 'id,asc'); }
    try { const result = await firstValueFrom(this.http.get<Page<Product>>(`${this.base}/product/search`, { params })); if (id === this.requestId) { this.rows.set(result.content); this.total.set(result.totalElements); this.totalPages.set(result.totalPages); } } catch { if (id === this.requestId) this.error.set('Could not load products.'); } finally { if (id === this.requestId) this.loading.set(false); }
  }
  changePage(delta: number): void { const next = this.page() + delta; if (next >= 0 && next < this.totalPages()) { this.page.set(next); void this.load(); } }
  nameOf(options: Option[], id: number): string { return options.find(option => option.id === id)?.name ?? '—'; }
  categoryName(id: number): string { const sub = this.subcategories().find(option => option.id === id); return this.nameOf(this.categories(), sub?.categoryId ?? 0); }
  imageUrl(path: string): string { return !path ? '' : /^https?:\/\//i.test(path) ? path : `${this.base}/${path.replace(/^\//,'')}`; }
  edit(product?: Product): void { this.editing = product ?? null; this.form = product ? { name:product.name, description:product.descriptionHtml ?? plainDescriptionHtml(product.description ?? ""), brandId:product.brandId ?? 0, baseUnitId:product.baseUnitId, subCategoryId:product.subCategoryId, productStockType:product.productStockType, priority:product.priority } : this.emptyForm(); this.file = null; this.open.set(true); }
  chooseFile(event: Event): void { this.file = (event.target as HTMLInputElement).files?.[0] ?? null; }
  async save(): Promise<void> { if (this.busy() || !this.form.name.trim() || !this.form.baseUnitId || !this.form.subCategoryId || (!this.editing && !this.file)) return; if (!hasDescriptionText(this.form.description)) { this.error.set('Product description is required'); return; } const body = new FormData(); for (const [key,value] of Object.entries(this.form)) body.append(key,typeof value === 'string' ? value.trim() : String(value)); body.set('descriptionFormatted','true'); body.set('brandId',String(this.form.brandId ?? 0)); if (this.file) body.append('image',this.file); if (this.editing) body.append('id',String(this.editing.id)); this.busy.set(true); this.error.set('');
    try { await firstValueFrom(this.editing ? this.http.put(`${this.base}/admin/product/update`,body) : this.http.post(`${this.base}/admin/product/save`,body)); this.open.set(false); await this.load(); } catch (error) { this.error.set(requestError(error, 'Could not save product.')); } finally { this.busy.set(false); }
  }
  async remove(id: number): Promise<void> { if (this.busy() || !confirm(this.i18n.t('Delete this product?'))) return; this.busy.set(true); this.error.set(''); try { await firstValueFrom(this.http.delete(`${this.base}/admin/product/${id}`,{responseType:'text'})); if (this.rows().length === 1 && this.page() > 0) this.page.update(value => value - 1); await this.load(); } catch (error) { this.error.set(requestError(error, 'Could not delete product.')); } finally { this.busy.set(false); } }
}
