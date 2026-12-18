import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthStore } from '../auth/auth.store';
import { NotificacionStore } from '../notificaciones/notificacion.store';

/** ProblemDetails (RFC 7807) tal como lo emite la API. */
export interface ProblemaApi {
  status: number;
  title: string;
  detail?: string;
  codigo?: string;
  traceId?: string;
  errors?: Record<string, string[]>;
}

/** Adjunta `Authorization: Bearer <token>` solo a las peticiones hacia nuestra API. */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const token = inject(AuthStore).token();
  const esApi = req.url.startsWith(environment.apiUrl);
  const esLogin = req.url.endsWith('/auth/login');
  if (!token || !esApi || esLogin) return next(req);
  return next(req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }));
};

/**
 * Manejo global de errores HTTP:
 * - 401 → cierra sesión y redirige al login (sesión expirada o token inválido).
 * - 403, 0 (sin conexión), 5xx → notificación global.
 * - 400 / 404 / 422 → se propagan para que la pantalla los muestre en contexto.
 */
export const erroresInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthStore);
  const notificaciones = inject(NotificacionStore);

  return next(req).pipe(
    catchError((err: unknown) => {
      if (!(err instanceof HttpErrorResponse)) return throwError(() => err);
      const problema = aProblema(err);

      if (err.status === 401 && !req.url.endsWith('/auth/login')) {
        notificaciones.advertencia(problema.detail ?? 'Su sesión expiró. Inicie sesión nuevamente.');
        auth.cerrarSesion(true);
      } else if (err.status === 403) {
        notificaciones.error(problema.detail ?? 'No tiene permiso para esta operación.');
      } else if (err.status === 0) {
        notificaciones.error('No fue posible conectar con el servidor. Verifique que la API esté en ejecución.');
      } else if (err.status === 429) {
        notificaciones.advertencia('Demasiados intentos. Espere un minuto e intente de nuevo.');
      } else if (err.status >= 500) {
        notificaciones.error(`${problema.detail ?? 'Error interno del servidor.'}${problema.traceId ? ` (traceId: ${problema.traceId})` : ''}`);
      }
      return throwError(() => problema);
    }),
  );
};

export function aProblema(err: HttpErrorResponse): ProblemaApi {
  const cuerpo = err.error;
  if (cuerpo && typeof cuerpo === 'object' && 'title' in cuerpo) {
    return { ...(cuerpo as ProblemaApi), status: err.status };
  }
  return { status: err.status, title: err.statusText || 'Error', detail: err.message };
}

export function esProblema(e: unknown): e is ProblemaApi {
  return !!e && typeof e === 'object' && 'status' in e && 'title' in e;
}
