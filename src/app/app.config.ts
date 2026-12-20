import { registerLocaleData } from '@angular/common';
import { provideHttpClient, withFetch, withInterceptors } from '@angular/common/http';
import localeEsCo from '@angular/common/locales/es-CO';
import { ApplicationConfig, DEFAULT_CURRENCY_CODE, LOCALE_ID, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { routes } from './app.routes';
import { environment } from '../environments/environment';
import { authInterceptor, erroresInterceptor } from './core/http/interceptores';

registerLocaleData(localeEsCo);

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    // withComponentInputBinding: parámetros de ruta y query params llegan como input() del componente.
    provideRouter(routes, withComponentInputBinding()),
    // Orden: token → manejo de errores → (solo en el build demo) API simulada en el navegador.
    provideHttpClient(withFetch(), withInterceptors([authInterceptor, erroresInterceptor, ...environment.interceptoresExtra])),
    { provide: LOCALE_ID, useValue: 'es-CO' },
    { provide: DEFAULT_CURRENCY_CODE, useValue: 'COP' },
  ],
};
