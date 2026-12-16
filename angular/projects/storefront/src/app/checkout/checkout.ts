import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { API_BASE } from '@shared/api-base';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';

@Component({
  selector: 'app-checkout',
  imports: [ReactiveFormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './checkout.html',
  styleUrl: './checkout.css',
})
export class Checkout {
  private readonly http = inject(HttpClient);
  private readonly base = inject(API_BASE);
  readonly status = signal('');
  readonly fields = [
    { key: 'name', label: 'Name' }, { key: 'email', label: 'Email' },
    { key: 'address', label: 'Address' }, { key: 'city', label: 'City' },
    { key: 'zip', label: 'ZIP' },
  ] as const;
  readonly form = inject(FormBuilder).nonNullable.group({
    name: '', email: ['', Validators.email], address: '', city: '', zip: '',
  });

  submit(): void {
    if (this.form.invalid) return;
    this.status.set('Checking stock…');
    this.http.post(this.base + '/cart/me/check-stock', {}).subscribe({
      next: () => this.status.set('Stock confirmed. Order placement is not available yet.'),
      error: () => this.status.set('Stock could not be confirmed. Check your cart and sign-in status.'),
    });
  }
}
