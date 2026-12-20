import { requestError } from '../request-error';
import { AdminDropdown, DropdownOption } from '../dropdown';
import { RowActions } from '../row-actions';
import { SortHeader } from '../sort-header';
import { TableSkeleton } from '../table-skeleton';
import { HttpClient } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { API_BASE } from '@shared/api-base';
import { LanguageService } from '../language';
type Kind = 'category' | 'subcategory' | 'movement-type';
type SortField = 'id' | 'name' | 'priority' | 'category';
type SortDirection = 'asc' | 'desc';
interface Row { id: number; name: string; priority?: number; categoryId?: number; movementDirection?: 'POSITIVE' | 'NEGATIVE' }
@Component({ selector: 'app-reference-data', imports: [AdminDropdown, DropdownOption, FormsModule, RouterLink, TableSkeleton, RowActions, SortHeader], templateUrl: './reference-data.html', changeDetection: ChangeDetectionStrategy.OnPush })
export class ReferenceData {
  readonly i18n = inject(LanguageService); private readonly http = inject(HttpClient); private readonly base = inject(API_BASE);
  readonly kind = inject(ActivatedRoute).snapshot.data['kind'] as Kind;
  readonly rows = signal<Row[]>([]); readonly categories = signal<Row[]>([]); readonly loading = signal(true); readonly busy = signal(false); readonly open = signal(false); readonly error = signal('');
  private readonly sort = signal<{ field: SortField; direction: SortDirection }>({ field: 'priority', direction: 'asc' });
  readonly sortedRows = computed(() => {
    const rows = this.rows();
    if (this.kind === 'movement-type') return rows;

    const { field, direction } = this.sort();
    const multiplier = direction === 'asc' ? 1 : -1;
    const collator = new Intl.Collator(this.i18n.language());
    const value = (row: Row) => field === 'category' ? this.categoryName(row.categoryId) : row[field];

    return [...rows].sort((a, b) => {
      const left = value(a);
      const right = value(b);
      if (left === right) return 0;
      if (left == null) return 1;
      if (right == null) return -1;
      if (typeof left === 'number' && typeof right === 'number') return multiplier * (left - right);
      return multiplier * collator.compare(String(left), String(right));
    });
  });
  editing: number | null = null; name = ''; priority = 0; categoryId = 0; direction: 'POSITIVE' | 'NEGATIVE' = 'POSITIVE';
  get title(): string { return this.kind === 'category' ? 'Categories' : this.kind === 'subcategory' ? 'Subcategories' : 'Movement types'; }
  constructor() { void this.load(); }
  sortBy(field: SortField): void {
    this.sort.set({ field, direction: this.sortState(field) === 'asc' ? 'desc' : 'asc' });
  }
  sortState(field: SortField): SortDirection | '' {
    const sort = this.sort();
    return sort.field === field ? sort.direction : '';
  }
  ariaSort(field: SortField): 'ascending' | 'descending' | null {
    const direction = this.sortState(field);
    if (!direction) return null;
    return direction === 'asc' ? 'ascending' : 'descending';
  }
  async load(): Promise<void> {
    this.loading.set(true); this.error.set('');
    try { const requests = [firstValueFrom(this.http.get<Row[]>(`${this.base}/${this.kind}/all`))]; if (this.kind === 'subcategory') requests.push(firstValueFrom(this.http.get<Row[]>(`${this.base}/category/all`))); const [rows, categories] = await Promise.all(requests); this.rows.set(rows); if (categories) this.categories.set(categories); }
    catch { this.error.set('Could not load records.'); } finally { this.loading.set(false); }
  }
  edit(row?: Row): void { this.editing = row?.id ?? null; this.name = row?.name ?? ''; this.priority = row?.priority ?? 0; this.categoryId = row?.categoryId ?? 0; this.direction = row?.movementDirection ?? 'POSITIVE'; this.open.set(true); }
  async save(): Promise<void> {
    if (this.busy() || !this.name.trim() || (this.kind === 'subcategory' && !this.categoryId)) return;
    const fields: Record<string, string | number> = { name: this.name.trim() };
    if (this.kind !== 'movement-type') fields['priority'] = this.priority;
    if (this.kind === 'subcategory') fields['categoryId'] = this.categoryId;
    if (this.kind === 'movement-type') fields['movementDirection'] = this.direction;
    if (this.editing !== null) fields['id'] = this.editing;
    this.busy.set(true); this.error.set('');
    try { await firstValueFrom(this.editing === null ? this.http.post(`${this.base}/admin/${this.kind}/save`, fields) : this.http.put(`${this.base}/admin/${this.kind}/update`, fields)); this.open.set(false); await this.load(); }
    catch (error) { this.error.set(requestError(error, 'Could not save record.')); } finally { this.busy.set(false); }
  }
  async remove(id: number): Promise<void> {
    if (this.busy() || !confirm(this.i18n.t('Delete this record?'))) return;
    this.busy.set(true); this.error.set('');
    try { await firstValueFrom(this.http.delete(`${this.base}/admin/${this.kind}/${id}`, { responseType: 'text' })); await this.load(); }
    catch (error) { this.error.set(requestError(error, 'Could not delete record.')); } finally { this.busy.set(false); }
  }
  categoryName(id?: number): string { return this.categories().find(category => category.id === id)?.name ?? '—'; }
}
