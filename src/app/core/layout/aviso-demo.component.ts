import { Component } from '@angular/core';
import { environment } from '../../../environments/environment';

/** Aviso permanente del build demo: deja claro que la API es simulada y da las credenciales. */
@Component({
  selector: 'app-aviso-demo',
  template: `
    @if (demo) {
      <div class="aviso no-imprimir" role="note">
        <strong>Modo demo</strong>
        <span>La API se simula en tu navegador con las mismas reglas del backend .NET.
          Usuarios <code>coordinador</code> / <code>operador</code> · clave <code>Logistica2026*</code>.
          La resolución DIAN principal está casi agotada: desde la 6.ª venta factura con la contingencia.</span>
        <a href="https://github.com/danni621/logistica-back-lt" target="_blank" rel="noopener">Ver backend</a>
        <button type="button" (click)="reiniciar()">Reiniciar datos</button>
      </div>
    }
  `,
  styles: `
    .aviso { display: flex; flex-wrap: wrap; gap: .4rem .75rem; align-items: center; padding: .5rem 1rem;
      background: #fff6dd; border-bottom: 1px solid #f2d37c; color: #5a3f00; font-size: .85rem; }
    .aviso span { flex: 1; min-width: 240px; }
    code { background: #ffffff99; padding: 0 .25rem; border-radius: 4px; }
    a, button { color: #5a3f00; font: inherit; font-weight: 600; }
    button { background: none; border: 1px solid #c9a23a; border-radius: 6px; padding: .15rem .6rem; cursor: pointer; }
  `,
})
export class AvisoDemoComponent {
  protected readonly demo = environment.demo;

  protected reiniciar(): void {
    localStorage.removeItem('logistica.demo.datos');
    sessionStorage.clear();
    location.reload();
  }
}
