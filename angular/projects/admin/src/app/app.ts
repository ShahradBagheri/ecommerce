import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { LanguageService } from './language';
import { RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet],
  template: `<router-outlet />
    <button class="language-toggle" type="button" (click)="i18n.toggle()" [attr.aria-label]="i18n.language() === 'en' ? 'Switch to Persian' : 'Switch to English'" [attr.title]="i18n.language() === 'en' ? 'Switch to Persian' : 'Switch to English'"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/></svg></button>
    <button class="theme-toggle" type="button" (click)="toggleTheme()"
      [attr.aria-label]="i18n.t(dark() ? 'Switch to light mode' : 'Switch to dark mode')"
      [attr.title]="dark() ? 'Switch to light mode' : 'Switch to dark mode'">
      <span aria-hidden="true">{{ dark() ? '☀' : '☾' }}</span>
    </button>`,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class App {
  readonly i18n = inject(LanguageService);
  readonly dark = signal(localStorage.getItem('theme') === 'dark');

  constructor() {
    document.documentElement.classList.toggle('dark', this.dark());
  }

  toggleTheme(): void {
    this.dark.update(value => !value);
    document.documentElement.classList.toggle('dark', this.dark());
    localStorage.setItem('theme', this.dark() ? 'dark' : 'light');
  }
}

