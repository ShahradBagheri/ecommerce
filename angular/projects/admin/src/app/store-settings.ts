import { requestError } from './request-error';
import { HttpClient } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { API_BASE } from '@shared/api-base';
import { LanguageService } from './language';
import { TableSkeleton } from './table-skeleton';
interface Settings { storeName: string; aboutDescription: string | null; storeTelephone: string; storeEmail: string; storeMobile: string; storeAddress: string; storeTelegramUrl: string; storeInstagramUrl: string; storeLanguage: string; allowNegativeStock: boolean; logoUrl?: string; bannerUrl?: string; darkLogoUrl?: string; darkBannerUrl?: string; heroImageUrl?: string | null }
@Component({ selector: 'app-store-settings', imports: [FormsModule, RouterLink, TableSkeleton], templateUrl: './store-settings.html', changeDetection: ChangeDetectionStrategy.OnPush })
export class StoreSettings {
  readonly i18n = inject(LanguageService); private readonly http = inject(HttpClient); private readonly base = inject(API_BASE);
  readonly loaded = signal(false); readonly loading = signal(true); readonly busy = signal(false); readonly error = signal(''); readonly saved = signal(false);
  settings: Settings = { storeName:'', aboutDescription:'', storeTelephone:'', storeEmail:'', storeMobile:'', storeAddress:'', storeTelegramUrl:'', storeInstagramUrl:'', storeLanguage:'', allowNegativeStock:false };
  readonly fields: { key: keyof Settings; label: string; type: string }[] = [
    {key:'storeName',label:'Store name',type:'text'}, {key:'storeTelephone',label:'Telephone',type:'tel'}, {key:'storeMobile',label:'Mobile',type:'tel'}, {key:'storeEmail',label:'Email',type:'email'}, {key:'storeAddress',label:'Address',type:'text'}, {key:'storeTelegramUrl',label:'Telegram URL',type:'url'}, {key:'storeInstagramUrl',label:'Instagram URL',type:'url'}, {key:'storeLanguage',label:'Store language',type:'text'},
  ];
  readonly images = [{key:'logo',label:'Logo',url:'logoUrl'}, {key:'banner',label:'Banner',url:'bannerUrl'}, {key:'darkLogo',label:'Dark logo',url:'darkLogoUrl'}, {key:'darkBanner',label:'Dark banner',url:'darkBannerUrl'}] as const;
  private files: Record<string, File> = {};
  resetHeroImage = false;
  constructor() { void this.load(); }
  async load(): Promise<void> { this.loading.set(true); this.error.set(''); try { this.settings = await firstValueFrom(this.http.get<Settings>(`${this.base}/store-settings/load`)); this.loaded.set(true); } catch { this.error.set('Could not load store settings.'); } finally { this.loading.set(false); } }
  value(key: keyof Settings): string { return String(this.settings[key] ?? ''); }
  setValue(key: keyof Settings, value: string): void { Object.assign(this.settings, { [key]: value }); }
  setFile(key: string, event: Event): void { const file = (event.target as HTMLInputElement).files?.[0]; if (file) this.files[key] = file; else delete this.files[key]; }
  imageUrl(path?: string | null): string { return !path ? '' : /^https?:\/\//i.test(path) ? path : `${this.base}/${path.replace(/^\//, '')}`; }
  async save(settingsForm: HTMLFormElement): Promise<void> {
    if (this.busy() || !this.settings.storeName?.trim()) return;
    this.busy.set(true);
    this.error.set('');
    this.saved.set(false);
    const form = new FormData();
    for (const field of this.fields) form.append(field.key, this.value(field.key).trim());
    form.append('aboutDescription', (this.settings.aboutDescription ?? '').trim());
    form.append('allowNegativeStock', String(this.settings.allowNegativeStock));
    if (this.resetHeroImage) form.append('resetHeroImage', 'true');
    for (const [key, file] of Object.entries(this.files)) {
      if (key !== 'heroImage' || !this.resetHeroImage) form.append(key, file);
    }

    try {
      this.settings = await firstValueFrom(this.http.post<Settings>(`${this.base}/admin/store-settings/update`, form));
      this.files = {};
      this.resetHeroImage = false;
      settingsForm.querySelectorAll<HTMLInputElement>('input[type=file]').forEach(input => { input.value = ''; });
      this.saved.set(true);
    } catch (error) {
      this.error.set(requestError(error, 'Could not save store settings.'));
    } finally {
      this.busy.set(false);
    }
  }
}


