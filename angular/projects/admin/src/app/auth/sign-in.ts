import { LanguageService } from '../language';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { Subject, catchError, exhaustMap, finalize, EMPTY, tap } from 'rxjs';
import { HttpErrorResponse } from '@angular/common/http';
import { AdminSession } from './session';

@Component({
  selector: 'app-sign-in', imports: [ReactiveFormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush, templateUrl: './sign-in.html',
})
export class SignIn {
  readonly i18n = inject(LanguageService);
  private readonly session = inject(AdminSession);
  private readonly router = inject(Router);
  readonly form = inject(FormBuilder).nonNullable.group({ username: ['', Validators.required], password: ['', Validators.required] });
  readonly busy = signal(false);
  readonly error = signal('');
  readonly reveal = signal(false);
  readonly submitted = new Subject<void>();

  constructor() {
    this.submitted.pipe(exhaustMap(() => {
      if (this.form.invalid) { this.error.set('Please enter username and password.'); return EMPTY; }
      this.busy.set(true);
      this.error.set('');
      const { username, password } = this.form.getRawValue();
      return this.session.login(username, password).pipe(
        tap(() => { void this.router.navigateByUrl('/'); }),
        catchError((err: unknown) => {
          this.error.set(err instanceof HttpErrorResponse && typeof err.error?.message === 'string'
            ? err.error.message : 'Login request failed. Check backend and network.');
          return EMPTY;
        }),
        finalize(() => this.busy.set(false)),
      );
    }), takeUntilDestroyed()).subscribe();
  }

}

