import { InjectionToken } from '@angular/core';

export function resolveApiBase(configured: string, hostname: string): string {
  const host = hostname === '127.0.0.1' ? 'localhost' : hostname;
  return configured.trim().replace(/\/+$/, '') || `http://${host}:8080`;
}

export const API_BASE = new InjectionToken<string>('API base URL', {
  providedIn: 'root',
  factory: () => resolveApiBase(document.querySelector<HTMLMetaElement>('meta[name="api-base-url"]')?.content ?? '', location.hostname),
});
