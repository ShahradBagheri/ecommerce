import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { API_BASE } from '@shared/api-base';
import { LanguageService } from './language';
import { RowActions } from './row-actions';

interface Brand { id: number; name: string; imageUrl: string; priority: number }

@Component({
  selector: 'app-brands', imports: [FormsModule, RouterLink, RowActions], changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main class="management reference-page">
      <header><h1>{{ i18n.t('Brands') }}</h1><a class="home-link" routerLink="/">{{ i18n.t('Home') }}</a></header>
      <section class="card reference-card">
        <header><div><h2>{{ i18n.t('Brands') }}</h2><p>{{ i18n.t('Manage product brands') }}</p></div><button class="primary" (click)="edit()" [disabled]="busy()">+ {{ i18n.t('Add new') }}</button></header>
        @if (error()) { <p role="alert">{{ i18n.t(error()) }}</p> }
        @if (open()) {
          <form class="editor" (ngSubmit)="save()" ngNativeValidate>
            <h3>{{ i18n.t(editing ? 'Edit brand' : 'Add brand') }}</h3>
            <div class="settings-grid">
              <label>{{ i18n.t('Name') }}<input required maxlength="255" name="name" [(ngModel)]="name"></label>
              <label>{{ i18n.t('Priority') }}<input required min="0" step="1" type="number" name="priority" [(ngModel)]="priority"></label>
              <label>{{ i18n.t('Logo') }} @if (editing?.imageUrl) { <img class="settings-image" [src]="imageUrl(editing!.imageUrl)" [alt]="editing!.name"> }<input type="file" accept="image/*" [required]="!editing" (change)="chooseFile($event)"></label>
            </div>
            <button class="primary" [disabled]="busy()">{{ i18n.t(editing ? 'Update' : 'Create') }}</button>
            <button class="secondary" type="button" (click)="open.set(false)" [disabled]="busy()">{{ i18n.t('Cancel') }}</button>
          </form>
        }
        @if (loading()) { <p role="status">{{ i18n.t('Loading...') }}</p> }
        @else {
          <div class="table-wrap"><table class="responsive-table"><thead><tr><th>{{ i18n.t('Logo') }}</th><th>{{ i18n.t('Name') }}</th><th>{{ i18n.t('Priority') }}</th><th>{{ i18n.t('Actions') }}</th></tr></thead>
          <tbody>@for (brand of rows(); track brand.id) {
            <tr><td [attr.data-label]="i18n.t('Logo')"><img class="product-thumb" [src]="imageUrl(brand.imageUrl)" [alt]="brand.name"></td><td [attr.data-label]="i18n.t('Name')">{{ brand.name }}</td><td [attr.data-label]="i18n.t('Priority')">{{ brand.priority }}</td><td><app-row-actions [disabled]="busy()" (editRequested)="edit(brand)" (deleteRequested)="remove(brand.id)" /></td></tr>
          }</tbody></table></div>
          @if (!rows().length) { <p class="empty">{{ i18n.t('No records yet.') }}</p> }
        }
      </section>
    </main>
  `,
})
export class Brands {
  readonly i18n = inject(LanguageService);
  private readonly http = inject(HttpClient);
  private readonly base = inject(API_BASE);
  readonly rows = signal<Brand[]>([]);
  readonly loading = signal(true);
  readonly busy = signal(false);
  readonly open = signal(false);
  readonly error = signal('');
  editing: Brand | null = null;
  name = ''; priority = 0; file: File | null = null;
  constructor() { void this.load(); }
  async load(): Promise<void> {
    this.loading.set(true);
    try { this.rows.set(await firstValueFrom(this.http.get<Brand[]>(this.base + '/brand/all'))); }
    catch { this.error.set('Could not load brands.'); }
    finally { this.loading.set(false); }
  }
  edit(brand?: Brand): void {
    this.editing = brand ?? null; this.name = brand?.name ?? ''; this.priority = brand?.priority ?? 0; this.file = null;
    this.error.set(''); this.open.set(true);
  }
  imageUrl(path: string): string { return /^https?:\/\//i.test(path) ? path : this.base + '/' + path.replace(/^\//, ''); }
  chooseFile(event: Event): void { this.file = (event.target as HTMLInputElement).files?.[0] ?? null; }
  async save(): Promise<void> {
    if (this.busy() || !this.name.trim() || !Number.isSafeInteger(this.priority) || this.priority < 0 || (!this.editing && !this.file)) return;
    if (this.rows().some(brand => brand.id !== this.editing?.id && brand.name.toLowerCase() === this.name.trim().toLowerCase())) {
      this.error.set('Brand name already exists'); return;
    }
    const body = new FormData();
    body.append('name', this.name.trim()); body.append('priority', String(this.priority));
    if (this.file) body.append('image', this.file);
    if (this.editing) body.append('id', String(this.editing.id));
    this.busy.set(true); this.error.set('');
    try {
      await firstValueFrom(this.editing ? this.http.put(this.base + '/admin/brand/update', body) : this.http.post(this.base + '/admin/brand/save', body));
      this.open.set(false); await this.load();
    } catch (error) { this.error.set(error instanceof HttpErrorResponse && error.error?.message || 'Could not save brand.'); }
    finally { this.busy.set(false); }
  }
  async remove(id: number): Promise<void> {
    if (this.busy() || !confirm(this.i18n.t('Delete this brand?'))) return;
    this.busy.set(true); this.error.set('');
    try { await firstValueFrom(this.http.delete(this.base + '/admin/brand/' + id)); await this.load(); }
    catch (error) { this.error.set(error instanceof HttpErrorResponse && error.error?.message || 'Could not delete brand.'); }
    finally { this.busy.set(false); }
  }
}
