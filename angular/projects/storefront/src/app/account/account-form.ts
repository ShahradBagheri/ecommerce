import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { CustomerSession, customerReturnUrl } from './customer-session';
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
  private readonly route = inject(ActivatedRoute);
  readonly signup = this.route.snapshot.data['signup'] === true;
  readonly form = inject(FormBuilder).nonNullable.group({ identifier: '', password: '', confirmPassword: '', phoneNumber: '', email: '', code: '' });
  readonly verificationId = signal('');
  readonly error = signal('');
  readonly busy = signal(false);
  readonly language = document.documentElement.lang;
  readonly words = ({ en, fa, fr, es })[this.language as 'en' | 'fa' | 'fr' | 'es'] ?? fa;
  get identifierDirection(): string {
    return /^[+\d۰-۹٠-٩]/.test(this.form.controls.identifier.value.trim()) ? 'ltr' : 'auto';
  }

  startOver(): void {
    this.verificationId.set('');
    this.form.controls.code.reset();
    this.error.set('');
  }

  async submit(): Promise<void> {
    if (this.busy()) return;
    const { identifier, password, phoneNumber, email, confirmPassword, code } = this.form.getRawValue();
    const verificationId = this.verificationId();
    const normalizedCode = code.trim().replace(/[۰-۹٠-٩]/g, digit => String(digit.charCodeAt(0) & 15));
    const t = this.words.auth;
    let message = '';
    if (!this.signup && (!identifier.trim() || !password.trim())) message = t.loginMissingFields;
    else if (verificationId) message = /^[0-9]{6}$/.test(normalizedCode) ? '' : t.verificationCodeInvalid;
    else if (this.signup && !phoneNumber.trim()) message = t.phoneRequired;
    else if (this.signup && password.length < 6) message = t.passwordTooShort;
    else if (this.signup && password !== confirmPassword) message = t.passwordsDoNotMatch;
    this.error.set(message);
    if (message) return;
    this.busy.set(true);
    const userAgent = navigator.userAgent;
    try {
      if (this.signup && !verificationId) {
        const pending = await firstValueFrom(this.session.signup({
          phoneNumber: phoneNumber.trim(), password, email: email.trim() || undefined,
        }));
        this.form.controls.password.reset();
        this.form.controls.confirmPassword.reset();
        this.verificationId.set(pending.verificationId);
        return;
      }

      await firstValueFrom(verificationId
        ? this.session.verifySignup({ verificationId, code: normalizedCode, userAgent }, phoneNumber.trim())
        : this.session.login({ identifier: identifier.trim(), password, userAgent }));
      const params = this.route.snapshot.queryParamMap;
      const returnUrl = customerReturnUrl(this.router, params.get('returnUrl'));
      const product = params.get('product');
      const variant = params.get('variant');
      if (returnUrl) {
        await this.router.navigateByUrl(returnUrl, { replaceUrl: true });
      } else if (product && /^[1-9]\d*$/.test(product)) {
        await this.router.navigate(['/product', product], { queryParams: { variant }, replaceUrl: true });
      } else {
        await this.router.navigateByUrl('/profile', { replaceUrl: true });
      }
    } catch (error) {
      if (error instanceof HttpErrorResponse) {
        if (!this.signup && error.status === 401) return this.error.set(t.loginRejected);
        if (verificationId && error.status === 422) return this.error.set(t.verificationRejected);
        if (this.signup && error.status === 429) return this.error.set(t.verificationLimit);
        if (this.signup && error.status === 503) return this.error.set(t.verificationUnavailable);
      }
      this.error.set(error instanceof HttpErrorResponse && typeof error.error?.message === 'string'
        ? error.error.message : this.signup ? t.signupFailed : 'Login failed');
    } finally { this.busy.set(false); }
  }
}
