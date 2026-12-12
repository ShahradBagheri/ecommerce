import { bootstrapApplication } from '@angular/platform-browser';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { adminInterceptor } from './app/auth/session';
import { provideRouter } from '@angular/router';
import { App } from './app/app';
import { routes } from './app/routes';

bootstrapApplication(App, {
  providers: [provideHttpClient(withInterceptors([adminInterceptor])), provideRouter(routes)],
}).catch(error => console.error(error));
