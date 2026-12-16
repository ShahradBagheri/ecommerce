import { HttpClient } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { API_BASE } from '@shared/api-base';
import { StoreSettings } from '../api-models';
import { StoreIcon } from './store-icon';
import en from '../locales/en/translation.json';
import es from '../locales/es/translation.json';
import fa from '../locales/fa/translation.json';
import fr from '../locales/fr/translation.json';

@Component({
  selector: 'app-store-info',
  imports: [RouterLink, StoreIcon],
  templateUrl: './store-info.html',
  styleUrl: './store-info.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StoreInfo {
  private readonly http = inject(HttpClient);
  private readonly base = inject(API_BASE);
  private readonly destroyRef = inject(DestroyRef);
  readonly language = document.documentElement.lang;
  readonly words = ({ en, es, fa, fr })[this.language as 'en' | 'es' | 'fa' | 'fr'] ?? fa;
  readonly contact = inject(ActivatedRoute).snapshot.data['page'] === 'contact';
  readonly settings = signal<StoreSettings | null>(null);
  readonly loading = signal(true);
  readonly failed = signal(false);
  readonly name = computed(() => {
    const name = this.settings()?.storeName?.trim();
    return name && name !== 'default' ? name : this.words.home.storeName;
  });
  readonly logo = computed(() => {
    const path = this.settings()?.logoUrl;
    if (!path) return '';
    return /^https?:\/\//i.test(path) ? path : this.base + '/' + path.replace(/^\/+/, '');
  });
  readonly details = computed(() => {
    const settings = this.settings();
    return [
      { label: this.words.storeInfo.telephone, value: settings?.storeTelephone },
      { label: this.words.storeInfo.mobile, value: settings?.storeMobile },
      { label: this.words.accountPage.email, value: settings?.storeEmail },
      { label: this.words.accountPage.address, value: settings?.storeAddress },
    ].filter(item => item.value?.trim());
  });
  readonly socialLinks = computed(() => [
    { label: this.words.storeInfo.telegram, url: this.safeUrl(this.settings()?.storeTelegramUrl) },
    { label: this.words.storeInfo.instagram, url: this.safeUrl(this.settings()?.storeInstagramUrl) },
  ].filter(item => item.url));

  constructor() {
    this.http.get<StoreSettings>(this.base + '/store-settings/load').pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: settings => { this.settings.set(settings); this.loading.set(false); },
      error: () => { this.failed.set(true); this.loading.set(false); },
    });
  }

  private safeUrl(value?: string | null): string {
    if (!value) return '';
    try {
      const url = new URL(value);
      return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : '';
    } catch { return ''; }
  }
}
