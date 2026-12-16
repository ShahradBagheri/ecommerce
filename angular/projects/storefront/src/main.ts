import { bootstrapApplication } from '@angular/platform-browser';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { inject, provideAppInitializer } from '@angular/core';
import { CustomerSession, customerInterceptor } from './app/account/customer-session';
import { provideRouter, withInMemoryScrolling, withViewTransitions } from '@angular/router';
import { App } from './app/app';
import { routes } from './app/routes';

bootstrapApplication(App, {
  providers: [
    provideHttpClient(withInterceptors([customerInterceptor])),
    provideRouter(routes, withInMemoryScrolling({ anchorScrolling: 'enabled', scrollPositionRestoration: 'enabled' }), withViewTransitions()),
    provideAppInitializer(() => { inject(CustomerSession); }),
  ],
}).catch(error => console.error(error));
