import { RowActions } from '../row-actions';
import { TableSkeleton } from '../table-skeleton';
import { LanguageService } from '../language';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { Unit, UnitService } from './unit-service';
import { AdminSession } from '../auth/session';

@Component({
  selector: 'app-units', imports: [ReactiveFormsModule, RouterLink, TableSkeleton, RowActions],
  templateUrl: './units.html', changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Units {
  readonly i18n = inject(LanguageService);
  private readonly api = inject(UnitService);
  private readonly session = inject(AdminSession);
  private readonly router = inject(Router);
  readonly rows = signal<Unit[]>([]);
  readonly loading = signal(true);
  readonly busy = signal(false);
  readonly open = signal(false);
  readonly editing = signal<number | null>(null);
  readonly error = signal('');
  readonly form = inject(FormBuilder).nonNullable.group({ name: ['', Validators.required], shortName: ['', Validators.required] });

  constructor() { void this.load(); }

  async load(): Promise<void> {
    this.loading.set(true);
    this.error.set('');
    try { this.rows.set(await firstValueFrom(this.api.all())); }
    catch { this.error.set('Failed to load units'); }
    finally { this.loading.set(false); }
  }

  edit(unit?: Unit): void {
    this.editing.set(unit?.id ?? null);
    this.form.reset({ name: unit?.name ?? '', shortName: unit?.shortName ?? '' });
    this.open.set(true);
  }

  async save(): Promise<void> {
    const { name, shortName } = this.form.getRawValue();
    if (this.busy() || !name.trim() || !shortName.trim()) return;
    this.busy.set(true);
    try {
      await firstValueFrom(this.api.save({ name: name.trim(), shortName: shortName.trim() }, this.editing()));
      this.open.set(false);
      await this.load();
    } catch { this.error.set('Failed to save unit'); }
    finally { this.busy.set(false); }
  }

  async remove(id: number): Promise<void> {
    if (this.busy() || !confirm(this.i18n.t('Are you sure you want to delete this unit?'))) return;
    this.busy.set(true);
    try { await firstValueFrom(this.api.remove(id)); await this.load(); }
    catch { this.error.set('Failed to delete unit'); }
    finally { this.busy.set(false); }
  }

  logout(): void { this.session.clear(); void this.router.navigateByUrl('/signin'); }
}
