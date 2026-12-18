import { AdminDropdown, DropdownOption } from './dropdown';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { API_BASE } from '@shared/api-base';
import { destinations } from './import-schema';
import { makeTemplate, readImport, type ImportRow } from './import-workbook';
import { LanguageService } from './language';
import { type Batch, planCatalog, saveCatalog } from './catalog-import';

type RowResult = { state: 'Saved' | 'Failed' | 'Unconfirmed'; detail?: string };

@Component({
  selector: 'app-import-excel',
  imports: [AdminDropdown, DropdownOption, FormsModule],
  templateUrl: './import-excel.html',
  styleUrl: './import-excel.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ImportExcel {
  private readonly http = inject(HttpClient);
  private readonly base = inject(API_BASE);
  private readonly destroyRef = inject(DestroyRef);
  readonly i18n = inject(LanguageService);
  readonly destinations = Object.entries(destinations);
  readonly destination = signal('product');
  readonly rows = signal<ImportRow[]>([]);
  readonly error = signal('');
  readonly busy = signal(false);
  readonly started = signal(false);
  readonly fileName = signal('');
  readonly results = signal<Record<number, RowResult>>({});
  readonly saved = computed(() => Object.values(this.results()).filter(row => row.state === 'Saved').length);
  readonly invalid = computed(() => this.rows().filter(row => row.error).length);
  readonly catalog = signal(false);
  readonly batches = signal<Batch[]>([]);
  readonly panels = destinations;
  readonly created = signal(0);
  readonly matched = signal(0);
  readonly current = signal('');
  readonly complete = signal(false);
  readonly total = computed(() => this.batches().reduce((sum, batch) => sum + batch.rows.length, 0));
  readonly missingPhotos = computed(() => this.batches().find(batch => batch.stage === 'product')
    ?.rows.filter(row => !row.images.has('image')).length ?? 0);

  readonly photos = signal(false);
  readonly replacements = signal<{ id: number; expectedUrl: string; file: File }[]>([]);
  readonly replaced = signal(0);

  async choosePhotos(input: HTMLInputElement): Promise<void> {
    const files = Array.from(input.files ?? []);
    input.value = '';
    if (this.busy() || !files.length) return;
    this.reset();
    this.busy.set(true);
    try {
      const products = await firstValueFrom(this.http.get<{id: number; imageUrl: string | null}[]>(this.base + '/product/all'));
      const urls = new Map(products.map(p => [p.id, p.imageUrl]));
      const seen = new Set<number>();
      const rows = files.map(file => {
        const match = /^(\d+)_(.+)\.(png|webp|jpe?g)$/i.exec(file.name);
        const id = Number(match?.[1]);
        const expectedUrl = urls.get(id);
        if (!match || !file.size || !expectedUrl || seen.has(id) || expectedUrl.split('/').pop() !== match[2]) {
          throw new Error(this.i18n.t('Check photo filename or duplicate ID') + ' — ' + file.name);
        }
        seen.add(id);
        return {id, expectedUrl, file};
      });
      this.replacements.set(rows);
    } catch (e) { this.error.set((e as Error).message); }
    finally { this.busy.set(false); }
  }

  async replacePhotos(): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true);
    this.error.set('');
    try {
      for (const row of this.replacements().slice(this.replaced())) {
        if (this.destroyRef.destroyed) return;
        const body = new FormData();
        body.append('expectedUrl', row.expectedUrl);
        body.append('image', row.file);
        await firstValueFrom(this.http.put(this.base + '/admin/product/' + row.id + '/image', body, {responseType: 'text'}));
        this.replaced.update(n => n + 1);
      }
    } catch (e) {
      this.error.set(this.replacements()[this.replaced()].file.name + ' — ' +
        (e instanceof HttpErrorResponse ? e.error?.message || this.requestError(e) : (e as Error).message));
    } finally { this.busy.set(false); }
  }

  changeMode(catalog: boolean, photos = false): void {
    this.photos.set(photos);
    this.catalog.set(catalog);
    this.reset();
  }

  async chooseCatalog(input: HTMLInputElement): Promise<void> {
    const files = Array.from(input.files ?? []);
    input.value = '';
    if (!files.length || this.busy()) return;
    this.reset();
    this.busy.set(true);
    try { this.batches.set(await planCatalog(files)); }
    catch (error) { this.error.set((error as Error).message); }
    finally { this.busy.set(false); }
  }

  async importCatalog(): Promise<void> {
    if (this.busy() || this.complete() || !this.total()) return;
    this.busy.set(true);
    this.started.set(true);
    this.created.set(0);
    this.matched.set(0);
    this.error.set('');
    this.current.set('');
    try {
      await saveCatalog(this.batches(), {
        all: stage => firstValueFrom(this.http.get<Record<string, string | number | null>[]>(this.base + '/' + stage + '/all')),
        create: (endpoint, body) => firstValueFrom(this.http.post<{ id: number }>(this.base + '/admin/' + endpoint, body)),
      }, (stage, row, status) => {
        if (this.destroyRef.destroyed) throw new Error('Import interrupted');
        this.current.set(this.i18n.t(destinations[stage].label) + ' — ' + this.i18n.t('Excel row') + ' ' + row);
        if (status === 'created') this.created.update(n => n + 1);
        if (status === 'matched') this.matched.update(n => n + 1);
      });
      this.complete.set(true);
    } catch (error) {
      const message = error instanceof HttpErrorResponse ? error.error?.message || this.requestError(error) : (error as Error).message;
      this.error.set(message);
    } finally { this.busy.set(false); }
  }

  constructor() {
    inject(ActivatedRoute).queryParamMap.pipe(takeUntilDestroyed()).subscribe(params => {
      const target = params.get('panel');
      if (target && Object.hasOwn(destinations, target) && !this.busy()) this.select(target);
    });
  }

  select(value: string): void {
    this.destination.set(value);
    this.reset();
  }

  private reset(): void {
    this.replaced.set(0);
    this.replacements.set([]);
    this.batches.set([]);
    this.complete.set(false);
    this.rows.set([]);
    this.results.set({});
    this.fileName.set('');
    this.error.set('');
    this.started.set(false);
  }

  async download(): Promise<void> {
    this.error.set('');
    this.busy.set(true);
    try {
      const blob = await makeTemplate(this.destination());
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = this.destination() + '-import-template.xlsx';
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      this.error.set('Could not generate the Excel template.');
    } finally { this.busy.set(false); }
  }

  async chooseFile(input: HTMLInputElement): Promise<void> {
    const file = input.files?.[0];
    input.value = '';
    if (!file || this.busy()) return;
    this.reset();
    this.fileName.set(file.name);
    this.busy.set(true);
    try {
      this.rows.set(await readImport(file, this.destination()));
    } catch (error) {
      this.error.set(error instanceof Error ? error.message : 'Could not open the workbook.');
    } finally { this.busy.set(false); }
  }

  async importRows(): Promise<void> {
    if (this.busy() || this.started() || this.invalid() || !this.rows().length) return;
    this.busy.set(true);
    this.started.set(true);
    this.error.set('');
    try {
      for (const row of this.rows()) {
        if (this.destroyRef.destroyed || !row.request) break;
        const { method, endpoint, body } = row.request;
        let result: RowResult;
        try {
          await firstValueFrom(this.http.request(method, this.base + '/admin/' + endpoint, { body, responseType: 'text' }));
          result = { state: 'Saved' };
        } catch (error) {
          const known = error instanceof HttpErrorResponse && error.status >= 400 && error.status < 500 && error.status !== 408;
          result = { state: known ? 'Failed' : 'Unconfirmed', detail: this.requestError(error) };
        }
        this.results.update(results => ({ ...results, [row.number]: result }));
        if (result.state === 'Unconfirmed') {
          this.error.set('Import stopped after an unconfirmed response. Check that row in the destination panel before uploading the remaining rows.');
          break;
        }
      }
    } finally { this.busy.set(false); }
  }

  private requestError(error: unknown): string {
    if (!(error instanceof HttpErrorResponse)) return 'Could not save this row.';
    if (!error.status) return 'The server connection was lost.';
    if (typeof error.error === 'string') {
      try {
        const response = JSON.parse(error.error);
        if (typeof response?.message === 'string') return response.message;
      } catch { /* The server returned a non-JSON response. */ }
    }
    return 'Request failed (' + error.status + ').';
  }
}
