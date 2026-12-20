import { requestError } from './request-error';
import { AdminDropdown, DropdownOption } from './dropdown';
import { RowActions } from './row-actions';
import { SortHeader } from './sort-header';
import { NgTemplateOutlet } from '@angular/common';
import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { afterNextRender, ChangeDetectionStrategy, Component, DestroyRef, ElementRef, inject, Injector, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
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
type ProductFields = Omit<Product, 'id' | 'imageUrl' | 'descriptionHtml' | 'priority'> & { priority: number | null };
@Component({
  selector: 'app-products',
  imports: [AdminDropdown, DropdownOption, FormsModule, NgTemplateOutlet, TableSkeleton, TableFilter, SortHeader, RowActions, RichDescription],
  templateUrl: './products.html',
  styleUrls: ['./catalog-editor.css', './products.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Products {
  readonly i18n = inject(LanguageService); private readonly http = inject(HttpClient); private readonly base = inject(API_BASE);
  readonly rows = signal<Product[]>([]); readonly categories = signal<Option[]>([]); readonly subcategories = signal<Option[]>([]); readonly units = signal<Option[]>([]); readonly brands = signal<Option[]>([]);
  readonly loading = signal(true); readonly busy = signal(false); readonly open = signal(false); readonly error = signal('');
  readonly optionsError = signal('');
  readonly saveError = signal('');
  readonly saved = signal(false);
  readonly imagePreview = signal('');
  readonly page = signal(0); readonly totalPages = signal(0); readonly total = signal(0); private requestId = 0;
  filters = { productName:'', categoryId:'', subcategoryId:'', unitId:'', productStockType:'' };
  readonly sortField = signal(''); readonly sortDirection = signal<'asc' | 'desc'>('asc');
  readonly columns = [
    { field: 'name', label: 'Product' },
    { field: 'subcategory.category.name', label: 'Category' },
    { field: 'subcategory.name', label: 'Subcategory' },
    { field: 'baseUnit.name', label: 'Base unit' },
    { field: 'productStockType', label: 'Stock type' },
    { field: 'priority', label: 'Priority' },
  ];
  editing: Product | null = null; form: ProductFields = this.emptyForm(); file: File | null = null;
  private readonly filterChanges = new Subject<void>();
  private readonly injector = inject(Injector);
  private readonly editorHeading = viewChild<ElementRef<HTMLElement>>('editorHeading');
  private readonly addButton = viewChild<ElementRef<HTMLButtonElement>>('addButton');

  constructor() {
    inject(DestroyRef).onDestroy(() => this.setFile(null));
    this.filterChanges.pipe(debounceTime(400), takeUntilDestroyed()).subscribe(() => { void this.load(); });
    void this.loadOptions();
    void this.load();
  }
  hasFilters(): boolean { return Object.values(this.filters).some(value => !!value); }
  clearFilters(): void { this.filters = { productName:'', categoryId:'', subcategoryId:'', unitId:'', productStockType:'' }; this.page.set(0); void this.load(); }
  filterChanged(key: keyof Products['filters'], value: string): void { this.filters[key] = value; this.page.set(0); this.requestId++; this.filterChanges.next(); }
  sortBy(field: string): void {
    this.sortDirection.set(this.sortField() === field && this.sortDirection() === 'asc' ? 'desc' : 'asc');
    this.setSort(field);
  }

  setSort(field: string): void {
    if (this.sortField() !== field) this.sortDirection.set('asc');
    this.sortField.set(field);
    this.page.set(0);
    this.requestId++;
    this.filterChanges.next();
  }
  sortState(field: string): '' | 'asc' | 'desc' { return this.sortField() === field ? this.sortDirection() : ''; }
  ariaSort(field: string): 'ascending' | 'descending' | null { return this.sortField() === field ? (this.sortDirection() === 'asc' ? 'ascending' : 'descending') : null; }
  options(rows: Option[]): { value: string; label: string }[] { return rows.map(row => ({ value: String(row.id), label: row.name })); }
  stockOptions(): { value: string; label: string }[] { return [{ value:'SHARED', label:this.i18n.t('Shared') }, { value:'VARIANT', label:this.i18n.t('Variant') }]; }
  private emptyForm(): ProductFields { return { name:'', description:'', brandId:0, baseUnitId:0, subCategoryId:0, productStockType:'SHARED', priority:0 }; }
  async loadOptions(): Promise<void> {
    this.optionsError.set('');
    const sources = [
      { path: 'category', options: this.categories },
      { path: 'subcategory', options: this.subcategories },
      { path: 'unit', options: this.units },
      { path: 'brand', options: this.brands },
    ];
    await Promise.all(sources.map(async ({ path, options }) => {
      try {
        options.set(await firstValueFrom(this.http.get<Option[]>(`${this.base}/${path}/all`)));
      } catch {
        this.optionsError.set('Could not load catalog options.');
      }
    }));
  }
  async load(): Promise<void> { const id = ++this.requestId; this.loading.set(true); this.error.set(''); let params = new HttpParams().set('page', this.page()).set('size', 20); for (const [key,value] of Object.entries(this.filters)) if (value) params = params.set(key,value); if (this.sortField()) { params = params.append('sort', `${this.sortField()},${this.sortDirection()}`).append('sort', 'id,asc'); }
    try { const result = await firstValueFrom(this.http.get<Page<Product>>(`${this.base}/product/search`, { params })); if (id === this.requestId) { this.rows.set(result.content); this.total.set(result.totalElements); this.totalPages.set(result.totalPages); } } catch { if (id === this.requestId) this.error.set('Could not load products.'); } finally { if (id === this.requestId) this.loading.set(false); }
  }
  changePage(delta: number): void { const next = this.page() + delta; if (next >= 0 && next < this.totalPages()) { this.page.set(next); void this.load(); } }
  nameOf(options: Option[], id: number): string { return options.find(option => option.id === id)?.name ?? '—'; }
  categoryName(id: number): string { const sub = this.subcategories().find(option => option.id === id); return this.nameOf(this.categories(), sub?.categoryId ?? 0); }
  imageUrl(path: string): string { return !path ? '' : /^https?:\/\//i.test(path) ? path : `${this.base}/${path.replace(/^\//,'')}`; }
  edit(product?: Product): void {
    this.editing = product ?? null;
    this.form = product ? {
      name: product.name,
      description: product.descriptionHtml ?? plainDescriptionHtml(product.description ?? ''),
      brandId: product.brandId ?? 0,
      baseUnitId: product.baseUnitId,
      subCategoryId: product.subCategoryId,
      productStockType: product.productStockType,
      priority: product.priority ?? 0,
    } : this.emptyForm();
    this.setFile(null);
    this.saveError.set('');
    this.saved.set(false);
    this.open.set(true);
    afterNextRender(() => this.editorHeading()?.nativeElement.focus(), { injector: this.injector });
  }

  cancelEdit(): void {
    if (!this.busy()) this.closeEditor();
  }

  private closeEditor(): void {
    this.setFile(null);
    this.open.set(false);
    afterNextRender(() => this.addButton()?.nativeElement.focus(), { injector: this.injector });
  }

  chooseFile(event: Event): void {
    this.setFile((event.target as HTMLInputElement).files?.[0] ?? null);
  }

  private setFile(file: File | null): void {
    const previous = this.imagePreview();
    if (previous) URL.revokeObjectURL(previous);
    this.file = file;
    this.imagePreview.set(file ? URL.createObjectURL(file) : '');
  }

  private validate(): string {
    if (!this.form.name.trim()) return 'Enter a product name.';
    if (!this.form.subCategoryId) return 'Select a subcategory.';
    if (!hasDescriptionText(this.form.description)) return 'Product description is required';
    if (!this.editing && !this.file) return 'Upload a product image.';
    if (this.file && !/\.(jpe?g|png|gif|webp)$/i.test(this.file.name)) return 'Choose a JPG, PNG, GIF or WebP image.';
    if (!this.form.baseUnitId) return 'Select a base unit.';
    if (!Number.isSafeInteger(this.form.priority)) return 'Enter a whole number for priority.';
    return '';
  }

  async save(): Promise<void> {
    if (this.busy()) return;
    const validation = this.validate();
    this.saveError.set(validation);
    if (validation) return;

    const body = new FormData();
    for (const [key, value] of Object.entries(this.form)) {
      body.append(key, typeof value === 'string' ? value.trim() : String(value));
    }
    body.set('descriptionFormatted', 'true');
    body.set('brandId', String(this.form.brandId ?? 0));
    if (this.file) body.append('image', this.file);
    if (this.editing) body.append('id', String(this.editing.id));
    this.busy.set(true);
    try {
      const request = this.editing ? this.http.put(`${this.base}/admin/product/update`, body)
        : this.http.post(`${this.base}/admin/product/save`, body);
      await firstValueFrom(request);
      await this.load();
      this.closeEditor();
      this.saved.set(true);
    } catch (error) {
      this.saveError.set(error instanceof HttpErrorResponse && error.status === 413
        ? 'The image is too large. Choose a smaller file.'
        : requestError(error, 'Could not save product.'));
    } finally {
      this.busy.set(false);
    }
  }
  async remove(id: number): Promise<void> {
    if (this.busy() || !confirm(this.i18n.t('Delete this product?'))) return;
    this.busy.set(true);
    this.error.set('');
    this.saved.set(false);
    try {
      await firstValueFrom(this.http.delete(`${this.base}/admin/product/${id}`, { responseType: 'text' }));
      if (this.rows().length === 1 && this.page() > 0) this.page.update(value => value - 1);
      await this.load();
    } catch (error) {
      this.error.set(requestError(error, 'Could not delete product.'));
    } finally {
      this.busy.set(false);
    }
  }
}
