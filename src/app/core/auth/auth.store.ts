import { HttpClient } from '@angular/common/http';
import { Injectable, computed, effect, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../../environments/environment';

export type Rol = 'Operador' | 'Coordinador';

export interface Sesion {
  token: string;
  expiraEn: string; // ISO 8601
  usuario: string;
  nombreCompleto: string;
  rol: Rol;
}

const CLAVE_ALMACEN = 'logistica.sesion';

/**
 * Estado de autenticación basado en Signals.
 * - La sesión vive en un signal; el resto (autenticado, rol, minutos restantes) son computed.
 * - Se guarda en sessionStorage (se borra al cerrar la pestaña; menor exposición que localStorage).
 * - Un effect programa el cierre automático de sesión cuando el JWT expira.
 */
@Injectable({ providedIn: 'root' })
export class AuthStore {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);

  private readonly _sesion = signal<Sesion | null>(this.leerSesionGuardada());
  private readonly _ahora = signal(Date.now());

  readonly sesion = this._sesion.asReadonly();
  readonly token = computed(() => this._sesion()?.token ?? null);
  readonly autenticado = computed(() => {
    const s = this._sesion();
    return !!s && new Date(s.expiraEn).getTime() > this._ahora();
  });
  readonly rol = computed(() => this._sesion()?.rol ?? null);
  readonly esCoordinador = computed(() => this.rol() === 'Coordinador');
  readonly nombre = computed(() => this._sesion()?.nombreCompleto ?? '');

  constructor() {
    // Persistencia del estado + cierre automático al expirar.
    effect((onCleanup) => {
      const s = this._sesion();
      if (!s) {
        sessionStorage.removeItem(CLAVE_ALMACEN);
        return;
      }
      sessionStorage.setItem(CLAVE_ALMACEN, JSON.stringify(s));
      const restante = new Date(s.expiraEn).getTime() - Date.now();
      const temporizador = setTimeout(() => this.cerrarSesion(true), Math.max(0, restante));
      onCleanup(() => clearTimeout(temporizador));
    });
  }

  async iniciarSesion(usuario: string, contrasena: string): Promise<void> {
    const sesion = await firstValueFrom(
      this.http.post<Sesion>(`${environment.apiUrl}/auth/login`, { usuario, contrasena }),
    );
    this._ahora.set(Date.now());
    this._sesion.set(sesion);
  }

  cerrarSesion(porExpiracion = false): void {
    this._sesion.set(null);
    void this.router.navigate(['/login'], porExpiracion ? { queryParams: { expirada: 1 } } : {});
  }

  /** Re-evalúa la vigencia (lo usan los guards antes de navegar). */
  verificarVigencia(): boolean {
    this._ahora.set(Date.now());
    return this.autenticado();
  }

  private leerSesionGuardada(): Sesion | null {
    try {
      const crudo = sessionStorage.getItem(CLAVE_ALMACEN);
      if (!crudo) return null;
      const s = JSON.parse(crudo) as Sesion;
      return new Date(s.expiraEn).getTime() > Date.now() ? s : null;
    } catch {
      return null;
    }
  }
}
