import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { NotificacionStore } from './notificacion.store';

@Component({
  selector: 'app-notificaciones',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="pila no-imprimir" aria-live="polite">
      @for (n of store.items(); track n.id) {
        <div class="toast" [class]="n.tipo" role="status">
          <span>{{ n.mensaje }}</span>
          <button type="button" (click)="store.descartar(n.id)" aria-label="Cerrar">×</button>
        </div>
      }
    </div>
  `,
  styles: `
    .pila { position: fixed; right: 1rem; bottom: 1rem; display: grid; gap: .5rem; z-index: 1000; max-width: min(420px, 92vw); }
    .toast { display: flex; gap: .75rem; align-items: flex-start; padding: .75rem 1rem; border-radius: 10px;
      color: #fff; box-shadow: 0 6px 24px rgb(0 0 0 / .18); font-size: .92rem; }
    .toast span { flex: 1; }
    .toast button { background: none; border: 0; color: inherit; font-size: 1.2rem; cursor: pointer; line-height: 1; }
    .exito { background: var(--c-exito); }
    .error { background: var(--c-error); }
    .advertencia { background: var(--c-advertencia); color: #1f1300; }
  `,
})
export class NotificacionesComponent {
  protected readonly store = inject(NotificacionStore);
}
