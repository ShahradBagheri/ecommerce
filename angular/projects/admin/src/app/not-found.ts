import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-not-found',
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<main class="missing grid-shapes"><section>
    <h1>ERROR</h1><img class="light-logo" src="/images/error/404.svg" alt="404">
    <img class="dark-logo" src="/images/error/404-dark.svg" alt="404">
    <p>We can’t seem to find the page you are looking for!</p>
    <a class="secondary" routerLink="/">Back to Home Page</a>
  </section><footer>© {{ year }} - TailAdmin</footer></main>`,
})
export class NotFound { readonly year = new Date().getFullYear(); }
