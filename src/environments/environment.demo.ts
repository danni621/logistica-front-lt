import { HttpInterceptorFn } from '@angular/common/http';
import { apiSimuladaInterceptor } from '../app/demo/api-simulada.interceptor';

// Build de demostración pública (GitHub Pages). El simulador solo entra en este bundle.
export const environment = {
  production: true,
  apiUrl: '/api',
  demo: true,
  interceptoresExtra: [apiSimuladaInterceptor] as HttpInterceptorFn[],
};
