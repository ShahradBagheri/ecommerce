import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { afterNextRender, ChangeDetectionStrategy, Component, DestroyRef, ElementRef, inject, Injector, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { API_BASE } from '@shared/api-base';
import { ShowcaseItemType, ShowcaseResponse } from '@shared/showcase';
import { Subject, debounceTime, firstValueFrom } from 'rxjs';
import { AdminDropdown, DropdownOption } from './dropdown';
import { LanguageService } from './language';
import { requestError } from './request-error';
import { RowActions } from './row-actions';
import { SortHeader } from './sort-header';
import { TableFilter } from './table-filter';
import { TableSkeleton } from './table-skeleton';

interface Option { id: number; name: string }
interface Page<T> { content: T[]; totalElements: number; totalPages: number }

@Component({
  selector: 'app-showcase',
  imports: [AdminDropdown, DropdownOption, FormsModule, RowActions, SortHeader, TableFilter, TableSkeleton],
  templateUrl: './showcase.html',
  styleUrls: ['./catalog-editor.css', './showcase.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Showcase {
  readonly i18n = inject(LanguageService);
  private readonly http = inject(HttpClient);
  private readonly base = inject(API_BASE);
  private readonly injector = inject(Injector);

  readonly groups = [
    { type: 'PRODUCT', label: 'Product', endpoint: 'product', field: 'productIds', filter: 'productName' },
    { type: 'BRAND', label: 'Brand', endpoint: 'brand', field: 'brandIds', filter: 'brandName' },
    { type: 'CATEGORY', label: 'Category', endpoint: 'category', field: 'categoryIds', filter: 'categoryName' },
    { type: 'SUBCATEGORY', label: 'Subcategory', endpoint: 'subcategory', field: 'subcategoryIds', filter: 'subcategoryName' },
  ] as const;
  readonly options = signal<Record<ShowcaseItemType, Option[]>>({ PRODUCT: [], BRAND: [], CATEGORY: [], SUBCATEGORY: [] });
  readonly selected = signal<Record<ShowcaseItemType, number[]>>({ PRODUCT: [], BRAND: [], CATEGORY: [], SUBCATEGORY: [] });
  readonly rows = signal<ShowcaseResponse[]>([]);
  readonly loading = signal(true);
  readonly busy = signal(false);
  readonly open = signal(false);
  readonly error = signal('');
  readonly optionsError = signal('');
  readonly validation = signal('');
  readonly saved = signal(false);
  readonly imagePreview = signal('');
  readonly page = signal(0);
  readonly total = signal(0);
  readonly totalPages = signal(0);
  readonly sortField = signal('priority');
  readonly sortDirection = signal<'asc' | 'desc'>('asc');

  filters = { brandName: '', productName: '', categoryName: '', subcategoryName: '', mini: '' };
  editing: ShowcaseResponse | null = null;
  form: { mini: boolean; caption: string; priority: number | null } = { mini: false, caption: '', priority: 0 };
  file: File | null = null;
  private readonly editorHeading = viewChild<ElementRef<HTMLElement>>('editorHeading');
  private readonly addButton = viewChild<ElementRef<HTMLButtonElement>>('addButton');
  private requestId = 0;
  private readonly changes = new Subject<void>();

  constructor() {
    inject(DestroyRef).onDestroy(() => this.setFile(null));
    this.changes.pipe(debounceTime(400), takeUntilDestroyed()).subscribe(() => { void this.load(); });
    void this.loadOptions();
    void this.load();
  }

  async loadOptions(): Promise<void> {
    this.optionsError.set('');
    await Promise.all(this.groups.map(async group => {
      try {
        const options = await firstValueFrom(this.http.get<Option[]>(this.base + '/' + group.endpoint + '/all'));
        this.options.update(current => ({ ...current, [group.type]: options }));
      } catch (error) {
        this.optionsError.set(requestError(error, 'Could not load showcase options.'));
      }
    }));
  }

  async load(): Promise<void> {
    const id = ++this.requestId;
    this.loading.set(true);
    this.error.set('');
    let params = new HttpParams().set('page', this.page()).set('size', 20)
      .append('sort', this.sortField() + ',' + this.sortDirection()).append('sort', 'id,asc');
    for (const [key, value] of Object.entries(this.filters)) {
      if (value) params = params.set(key, value);
    }
    try {
      const result = await firstValueFrom(this.http.get<Page<ShowcaseResponse>>(this.base + '/showcase/search', { params }));
      if (id === this.requestId) {
        this.rows.set(result.content);
        this.total.set(result.totalElements);
        this.totalPages.set(result.totalPages);
      }
    } catch (error) {
      if (id === this.requestId) this.error.set(requestError(error, 'Could not load showcases.'));
    } finally {
      if (id === this.requestId) this.loading.set(false);
    }
  }

  filterChanged(key: keyof Showcase['filters'], value: string): void {
    this.filters[key] = value;
    this.refresh();
  }

  sortBy(field: string): void {
    this.sortDirection.set(this.sortField() === field && this.sortDirection() === 'asc' ? 'desc' : 'asc');
    this.sortField.set(field);
    this.refresh();
  }

  private refresh(): void {
    this.page.set(0);
    this.requestId++;
    this.changes.next();
  }

  sortState(field: string): '' | 'asc' | 'desc' {
    return this.sortField() === field ? this.sortDirection() : '';
  }

  ariaSort(field: string): 'ascending' | 'descending' | null {
    if (this.sortField() !== field) return null;
    return this.sortDirection() === 'asc' ? 'ascending' : 'descending';
  }

  miniOptions(): { value: string; label: string }[] {
    return [{ value: 'true', label: this.i18n.t('Yes') }, { value: 'false', label: this.i18n.t('No') }];
  }

  imageUrl(path: string): string {
    return /^https?:\/\//i.test(path) ? path : this.base + '/' + path.replace(/^\//, '');
  }

  changePage(delta: number): void {
    const next = this.page() + delta;
    if (next >= 0 && next < this.totalPages()) {
      this.page.set(next);
      void this.load();
    }
  }

  edit(row?: ShowcaseResponse): void {
    this.editing = row ?? null;
    this.form = { mini: row?.mini ?? false, caption: row?.caption ?? '', priority: row?.priority ?? 0 };
    const selected: Record<ShowcaseItemType, number[]> = { PRODUCT: [], BRAND: [], CATEGORY: [], SUBCATEGORY: [] };
    for (const item of row?.items ?? []) selected[item.type].push(item.targetId);
    this.selected.set(selected);
    this.setFile(null);
    this.saved.set(false);
    this.validation.set('');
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

  addTarget(type: ShowcaseItemType, id: number): void {
    if (!id || this.selected()[type].includes(id)) return;
    this.selected.update(current => ({ ...current, [type]: [...current[type], id] }));
  }

  removeTarget(type: ShowcaseItemType, id: number): void {
    this.selected.update(current => ({ ...current, [type]: current[type].filter(targetId => targetId !== id) }));
  }

  targetName(type: ShowcaseItemType, id: number): string {
    return this.options()[type].find(option => option.id === id)?.name
      || this.editing?.items.find(item => item.type === type && item.targetId === id)?.name || '#' + id;
  }

  targetNames(row: ShowcaseResponse, type: ShowcaseItemType): string {
    return row.items.filter(item => item.type === type).map(item => item.name || '#' + item.targetId).join(', ');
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

  async save(): Promise<void> {
    if (this.busy()) return;
    const selection = this.selected();
    const needsDestination = !this.editing || this.editing.items.length > 0;
    if (needsDestination && !this.groups.some(group => selection[group.type].length)) {
      this.validation.set('Select a showcase destination.');
      return;
    }
    const priority = this.form.priority;
    if (priority === null || !Number.isSafeInteger(priority)) {
      this.validation.set('Enter a whole number for priority.');
      return;
    }
    if (this.file && !/\.(jpe?g|png|gif|webp)$/i.test(this.file.name)) {
      this.validation.set('Choose a JPG, PNG, GIF or WebP image.');
      return;
    }

    const body = new FormData();
    for (const group of this.groups) {
      const ids = selection[group.type];
      if (ids.length) body.append(group.field, ids.join(','));
    }

    body.append('caption', this.form.caption.trim());
    body.append('mini', String(this.form.mini));
    body.append('priority', String(priority));
    if (this.file) body.append('image', this.file);
    if (this.editing) body.append('id', String(this.editing.id));
    this.busy.set(true);
    this.error.set('');
    this.validation.set('');
    try {
      const request = this.editing ? this.http.put(this.base + '/admin/showcase/update', body)
        : this.http.post(this.base + '/admin/showcase/save', body);
      await firstValueFrom(request);
      await this.load();
      this.closeEditor();
      this.saved.set(true);
    } catch (error) {
      this.validation.set(error instanceof HttpErrorResponse && error.status === 413
        ? 'The image is too large. Choose a smaller file.'
        : requestError(error, 'Could not save showcase.'));
    } finally {
      this.busy.set(false);
    }
  }

  async remove(id: number): Promise<void> {
    if (this.busy() || !confirm(this.i18n.t('Delete this showcase?'))) return;
    this.saved.set(false);
    this.busy.set(true);
    this.error.set('');
    try {
      await firstValueFrom(this.http.delete(this.base + '/admin/showcase/' + id, { responseType: 'text' }));
      if (this.rows().length === 1 && this.page() > 0) this.page.update(value => value - 1);
      await this.load();
    } catch (error) {
      this.error.set(requestError(error, 'Could not delete showcase.'));
    } finally {
      this.busy.set(false);
    }
  }
}
