import { HttpInterceptorFn } from '@angular/common/http';

export const environment = {
  production: false,
  apiUrl: 'http://localhost:5080/api',
  /** true solo en el build "demo" (GitHub Pages): la API se simula en el navegador. */
  demo: false,
  interceptoresExtra: [] as HttpInterceptorFn[],
};
