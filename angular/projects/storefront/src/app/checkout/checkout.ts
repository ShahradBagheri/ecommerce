import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';

@Component({
  selector: 'app-checkout',
  imports: [ReactiveFormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './checkout.html',
  styleUrl: './checkout.css',
})
export class Checkout {
  readonly fields = [
    { key: 'name', label: 'Name' }, { key: 'email', label: 'Email' },
    { key: 'address', label: 'Address' }, { key: 'city', label: 'City' },
    { key: 'zip', label: 'ZIP' },
  ] as const;
  readonly form = inject(FormBuilder).nonNullable.group({
    name: '', email: ['', Validators.email], address: '', city: '', zip: '',
  });

  submit(): void {
    if (this.form.valid) console.info('Checkout submitted');
  }
}
