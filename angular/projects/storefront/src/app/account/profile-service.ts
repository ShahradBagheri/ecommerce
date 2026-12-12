import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { forkJoin } from 'rxjs';
import { API_BASE } from '@shared/api-base';
import { UserProfileResponse, UpdateUserProfileRequest, OrderResponse } from '../api-models';

@Injectable({ providedIn: 'root' })
export class ProfileService {
  private readonly http = inject(HttpClient);
  private readonly base = inject(API_BASE);
  load() {
    return forkJoin({
      profile: this.http.get<UserProfileResponse>(this.base + '/profile/me'),
      orders: this.http.get<OrderResponse[]>(this.base + '/order/me'),
    });
  }
  save(profile: UpdateUserProfileRequest) { return this.http.put<UserProfileResponse>(this.base + '/profile/me', profile); }
}
