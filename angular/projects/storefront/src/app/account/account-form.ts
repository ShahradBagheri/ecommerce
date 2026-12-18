import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { CustomerSession } from './customer-session';
import { StoreIcon } from '../store/store-icon';
import en from '../locales/en/translation.json';
import fa from '../locales/fa/translation.json';
import fr from '../locales/fr/translation.json';
import es from '../locales/es/translation.json';

@Component({
  selector: 'app-account-form', imports: [ReactiveFormsModule, RouterLink, StoreIcon],
  changeDetection: ChangeDetectionStrategy.OnPush, templateUrl: './account-form.html', styleUrl: './account-form.css',
})
export class AccountForm {
  private readonly session = inject(CustomerSession);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute).snapshot;
  readonly signup = this.route.data['signup'] === true;
  readonly form = inject(FormBuilder).nonNullable.group({ identifier: '', password: '', confirmPassword: '', phoneNumber: '', email: '', address: '' });
  readonly error = signal('');
  readonly busy = signal(false);
  readonly language = document.documentElement.lang;
  readonly words = ({ en, fa, fr, es })[this.language as 'en' | 'fa' | 'fr' | 'es'] ?? fa;
  get identifierDirection(): string {
    return /^[+\d۰-۹٠-٩]/.test(this.form.controls.identifier.value.trim()) ? 'ltr' : 'auto';
  }

  async submit(): Promise<void> {
    if (this.busy()) return;
    const { identifier, password, phoneNumber, email, address, confirmPassword } = this.form.getRawValue();
    const t = this.words.auth;
    let message = '';
    if (!this.signup && (!identifier.trim() || !password.trim())) message = t.loginMissingFields;
    else if (this.signup && !phoneNumber.trim()) message = t.phoneRequired;
    else if (this.signup && password.length < 6) message = t.passwordTooShort;
    else if (this.signup && password !== confirmPassword) message = t.passwordsDoNotMatch;
    this.error.set(message);
    if (message) return;
    this.busy.set(true);
    const userAgent = navigator.userAgent;
    try {
      await firstValueFrom(this.signup
        ? this.session.signup({ phoneNumber: phoneNumber.trim(), password, email: email.trim() || undefined, address: address.trim() || undefined, userAgent })
        : this.session.login({ identifier: identifier.trim(), password, userAgent }));
      const product = this.route.queryParamMap.get('product');
      const variant = this.route.queryParamMap.get('variant');
      if (product && /^[1-9]\d*$/.test(product)) {
        await this.router.navigate(['/product', product], { queryParams: { variant }, replaceUrl: true });
      } else {
        await this.router.navigateByUrl('/profile', { replaceUrl: true });
      }
    } catch (error) {
      if (!this.signup && error instanceof HttpErrorResponse && error.status === 401) {
        this.error.set(t.loginRejected);
        return;
      }
      this.error.set(error instanceof HttpErrorResponse && typeof error.error?.message === 'string'
        ? error.error.message : this.signup ? 'Signup failed' : 'Login failed');
    } finally { this.busy.set(false); }
  }
}
