import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthStore, Rol } from './auth.store';
import { NotificacionStore } from '../notificaciones/notificacion.store';

/** Protege las rutas internas: sin sesión vigente redirige al login conservando el destino. */
export const autenticadoGuard: CanActivateFn = (_route, state) => {
  const auth = inject(AuthStore);
  if (auth.verificarVigencia()) return true;
  return inject(Router).createUrlTree(['/login'], { queryParams: { volverA: state.url } });
};

/** Evita mostrar el login a quien ya tiene sesión. */
export const invitadoGuard: CanActivateFn = () =>
  inject(AuthStore).verificarVigencia() ? inject(Router).createUrlTree(['/envios/nuevo']) : true;

/** Autorización por rol (el backend aplica la misma regla y responde 403). */
export const rolGuard = (...roles: Rol[]): CanActivateFn => () => {
  const auth = inject(AuthStore);
  const rol = auth.rol();
  if (rol && roles.includes(rol)) return true;
  inject(NotificacionStore).advertencia('Su rol no tiene permiso para acceder a esa sección.');
  return inject(Router).createUrlTree(['/envios/nuevo']);
};
