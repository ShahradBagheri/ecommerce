import { ChangeDetectionStrategy, Component } from '@angular/core';
import en from '../locales/en/translation.json';
import es from '../locales/es/translation.json';
import fa from '../locales/fa/translation.json';
import fr from '../locales/fr/translation.json';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<main class="policy"><h1>{{ copy.privacyPolicy }}</h1><p>{{ copy.privacyPlaceholder }}</p></main>',
  styles: ['.policy { max-width: 720px; margin: 32px auto; padding: 16px; } h1 { font-size: 1.8rem; font-weight: 800; margin-bottom: 16px; }'],
})
export class PrivacyPolicy {
  readonly copy = (({ en, es, fa, fr })[document.documentElement.lang as 'en' | 'es' | 'fa' | 'fr'] ?? fa).cart;
}
