import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { AdminRail } from './admin-rail';
@Component({ selector: 'app-admin-layout', imports: [RouterOutlet, AdminRail], template: '<div class="admin-page-shell"><app-admin-rail /><div class="admin-page-content"><router-outlet /></div></div>', changeDetection: ChangeDetectionStrategy.OnPush })
export class AdminLayout {}
