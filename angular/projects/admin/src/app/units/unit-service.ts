import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { API_BASE } from '@shared/api-base';

export interface UnitFields { name: string; shortName: string }
export interface Unit extends UnitFields { id: number }

@Injectable({ providedIn: 'root' })
export class UnitService {
  private readonly http = inject(HttpClient);
  private readonly base = inject(API_BASE);
  all() { return this.http.get<Unit[]>(this.base + '/unit/all'); }
  save(fields: UnitFields, id: number | null) {
    return id === null
      ? this.http.post<Unit>(this.base + '/admin/unit/save', fields)
      : this.http.put<Unit>(this.base + '/admin/unit/update', { id, ...fields });
  }
  remove(id: number) { return this.http.delete(this.base + '/admin/unit/' + id, { responseType: 'text' }); }
}
