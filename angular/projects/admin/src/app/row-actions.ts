import { ChangeDetectionStrategy, Component, inject, input, output } from '@angular/core';
import { LanguageService } from './language';
@Component({ selector: 'app-row-actions', changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<div class="row-actions">
    <button class="row-action" type="button" [disabled]="disabled()" [attr.aria-label]="i18n.t('Edit')" [attr.title]="i18n.t('Edit')" (click)="editRequested.emit()"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4Z"/></svg></button>
    <button class="row-action delete-action" type="button" [disabled]="disabled()" [attr.aria-label]="i18n.t('Delete')" [attr.title]="i18n.t('Delete')" (click)="deleteRequested.emit()"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg></button>
  </div>` })
export class RowActions {
  readonly i18n = inject(LanguageService); readonly disabled = input(false);
  readonly editRequested = output<void>(); readonly deleteRequested = output<void>();
}
