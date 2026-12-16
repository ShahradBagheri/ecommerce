import { LanguageService } from './language';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-not-found',
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<main class="missing grid-shapes"><section>
    <h1>{{ i18n.t('ERROR') }}</h1><img class="light-logo" src="/images/error/404.svg" alt="404">
    <img class="dark-logo" src="/images/error/404-dark.svg" alt="404">
    <p>{{ i18n.t('We can’t seem to find the page you are looking for!') }}</p>
    <a class="secondary" routerLink="/">{{ i18n.t('Back to Home Page') }}</a>
  </section><footer>© {{ year }} - TailAdmin</footer></main>`,
})
export class NotFound { readonly i18n = inject(LanguageService); readonly year = new Date().getFullYear(); }
