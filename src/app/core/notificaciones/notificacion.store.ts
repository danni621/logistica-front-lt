import { Injectable, signal } from '@angular/core';

export type TipoNotificacion = 'exito' | 'error' | 'advertencia';

export interface Notificacion {
  id: number;
  tipo: TipoNotificacion;
  mensaje: string;
}

@Injectable({ providedIn: 'root' })
export class NotificacionStore {
  private secuencia = 0;
  private readonly _items = signal<Notificacion[]>([]);
  readonly items = this._items.asReadonly();

  exito(mensaje: string) { this.agregar('exito', mensaje); }
  error(mensaje: string) { this.agregar('error', mensaje); }
  advertencia(mensaje: string) { this.agregar('advertencia', mensaje); }

  descartar(id: number) {
    this._items.update((lista) => lista.filter((n) => n.id !== id));
  }

  private agregar(tipo: TipoNotificacion, mensaje: string) {
    // Evita duplicados idénticos (p. ej. varias peticiones 401 simultáneas).
    if (this._items().some((n) => n.mensaje === mensaje)) return;
    const id = ++this.secuencia;
    this._items.update((lista) => [...lista, { id, tipo, mensaje }]);
    setTimeout(() => this.descartar(id), 6000);
  }
}
