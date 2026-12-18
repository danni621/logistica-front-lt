import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthStore } from '../auth/auth.store';

@Component({
  selector: 'app-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header class="barra no-imprimir">
      <div class="marca">
        <span class="logo" aria-hidden="true">▣</span>
        <span>Logística <strong>Envíos</strong></span>
      </div>
      <nav>
        <a routerLink="/envios/nuevo" routerLinkActive="activo">Nuevo envío</a>
        @if (auth.esCoordinador()) {
          <a routerLink="/reportes/ventas" routerLinkActive="activo">Reporte de ventas</a>
        }
      </nav>
      <div class="usuario">
        <span class="nombre">{{ auth.nombre() }} <small>· {{ auth.rol() }}</small></span>
        <button type="button" class="btn btn-secundario" (click)="auth.cerrarSesion()">Salir</button>
      </div>
    </header>
    <main class="contenido">
      <router-outlet />
    </main>
  `,
  styles: `
    .barra { display: flex; align-items: center; gap: 1.5rem; padding: .75rem 1.5rem; background: var(--c-primario);
      color: #fff; position: sticky; top: 0; z-index: 10; flex-wrap: wrap; }
    .marca { display: flex; align-items: center; gap: .5rem; font-size: 1.1rem; }
    .logo { color: var(--c-acento); font-size: 1.4rem; }
    nav { display: flex; gap: .25rem; flex: 1; }
    nav a { color: #dbe4ff; text-decoration: none; padding: .45rem .8rem; border-radius: 8px; }
    nav a.activo, nav a:hover { background: rgb(255 255 255 / .14); color: #fff; }
    .usuario { display: flex; align-items: center; gap: .75rem; }
    .nombre small { opacity: .75; }
    .contenido { max-width: 1180px; margin: 0 auto; padding: 1.5rem; }
    @media print { .contenido { padding: 0; max-width: none; } }
  `,
})
export class ShellComponent {
  protected readonly auth = inject(AuthStore);
}
