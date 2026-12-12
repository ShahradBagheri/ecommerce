import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet],
  template: '<router-outlet />',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class App {
  constructor() {
    document.documentElement.classList.toggle('dark', localStorage.getItem('theme') === 'dark');
    const language = localStorage.getItem('language');
    const locale = language && ['fa', 'en', 'fr', 'es'].includes(language) ? language : 'fa';
    document.documentElement.lang = locale;
    document.documentElement.dir = locale === 'fa' ? 'rtl' : 'ltr';
  }
}
