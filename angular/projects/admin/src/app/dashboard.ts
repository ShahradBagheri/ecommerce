import { LanguageService } from './language';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
@Component({ selector: 'app-dashboard', imports: [RouterLink], templateUrl: './dashboard.html', changeDetection: ChangeDetectionStrategy.OnPush })
export class Dashboard {
  readonly i18n = inject(LanguageService);
  get today(): string { return new Intl.DateTimeFormat(this.i18n.language() === 'fa' ? 'fa-IR' : 'en', { weekday: 'long', month: 'long', day: 'numeric' }).format(new Date()); }
}
