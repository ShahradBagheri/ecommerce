import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { API_BASE } from '@shared/api-base';
import { catchError, map, of } from 'rxjs';

interface Branding { logoUrl?: string | null; darkLogoUrl?: string | null }

@Injectable({ providedIn: 'root' })
export class BrandingService {
  private readonly base = inject(API_BASE);
  private readonly http = inject(HttpClient);
  readonly fallback = '/images/logo/auth-logo.svg';

  load() {
    return this.http.get<Branding>(this.base + '/store-settings/load').pipe(
      map(settings => ({ light: this.image(settings.logoUrl), dark: this.image(settings.darkLogoUrl) })),
      catchError(() => of({ light: this.fallback, dark: this.fallback })),
    );
  }

  private image(path?: string | null): string {
    if (!path) return this.fallback;
    return /^https?:\/\//i.test(path) ? path : this.base + '/' + path.replace(/^\/+/, '');
  }
}
