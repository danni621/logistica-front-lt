import { CurrencyPipe, DatePipe, DecimalPipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ReportesApi } from '../data-access/reportes.api';

/** HU-05: grid de ventas con acciones de reimpresión por fila. Paginación en servidor. */
@Component({
  selector: 'app-reporte-ventas',
  imports: [RouterLink, CurrencyPipe, DecimalPipe, DatePipe],
  template: `
    <div class="encabezado">
      <div>
        <h1>Reporte de ventas</h1>
        <p class="sub">{{ total() }} venta(s) registradas</p>
      </div>
      <button type="button" class="btn btn-secundario" (click)="recurso.reload()">↻ Actualizar</button>
    </div>

    <div class="tarjeta sin-relleno">
      <div class="tabla-scroll">
        <table class="grid">
          <thead>
            <tr>
              <th>N.º guía (remesa)</th>
              <th>Fecha</th>
              <th>Origen (ciudad / dirección)</th>
              <th>Destino (ciudad / dirección)</th>
              <th class="num">Peso</th>
              <th class="num">Valor declarado</th>
              <th class="num">Total</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            @for (v of filas(); track v.numeroRemesa) {
              <tr>
                <td><strong>{{ v.numeroRemesa }}</strong></td>
                <td>{{ v.fechaRegistro | date: 'dd/MM/yy HH:mm' }}</td>
                <td>{{ v.ciudadOrigen }}<br /><small>{{ v.direccionOrigen }}</small></td>
                <td>{{ v.ciudadDestino }}<br /><small>{{ v.direccionDestino }}</small></td>
                <td class="num">{{ v.pesoKg | number: '1.0-3' }} kg</td>
                <td class="num">{{ v.valorDeclarado | currency: 'COP' : 'symbol-narrow' : '1.0-0' }}</td>
                <td class="num">{{ v.total | currency: 'COP' : 'symbol-narrow' : '1.2-2' }}</td>
                <td class="acciones">
                  <a class="btn btn-mini" [routerLink]="['/envios', v.numeroRemesa]" [queryParams]="{ documento: 'remesa' }">Imprimir Guía</a>
                  <a class="btn btn-mini" [routerLink]="['/envios', v.numeroRemesa]" [queryParams]="{ documento: 'factura' }">Imprimir Factura</a>
                </td>
              </tr>
            } @empty {
              <tr>
                <td colspan="8" class="vacio">
                  {{ recurso.isLoading() ? 'Cargando…' : recurso.error() ? 'No fue posible cargar el reporte.' : 'Aún no hay ventas registradas.' }}
                </td>
              </tr>
            }
          </tbody>
        </table>
      </div>
      <div class="paginador">
        <button type="button" class="btn btn-secundario" [disabled]="pagina() <= 1" (click)="pagina.set(pagina() - 1)">‹ Anterior</button>
        <span>Página {{ pagina() }} de {{ totalPaginas() }}</span>
        <button type="button" class="btn btn-secundario" [disabled]="pagina() >= totalPaginas()" (click)="pagina.set(pagina() + 1)">Siguiente ›</button>
      </div>
    </div>
  `,
  styles: `
    .encabezado { display: flex; justify-content: space-between; align-items: flex-end; margin-bottom: 1rem; }
    .sub { margin: .25rem 0 0; color: var(--c-texto-suave); }
    .sin-relleno { padding: 0; overflow: hidden; }
    .tabla-scroll { overflow-x: auto; }
    .acciones { white-space: nowrap; display: flex; gap: .35rem; }
    .vacio { text-align: center; color: var(--c-texto-suave); padding: 2rem; }
    .paginador { display: flex; justify-content: flex-end; align-items: center; gap: .75rem; padding: .75rem 1rem;
      border-top: 1px solid var(--c-borde); }
  `,
})
export class ReporteVentasPage {
  protected readonly pagina = signal(1);
  protected readonly tamanoPagina = 20;

  protected readonly recurso = inject(ReportesApi).ventasRecurso(this.pagina, this.tamanoPagina);

  protected readonly filas = computed(() => (this.recurso.hasValue() ? this.recurso.value().items : []));
  protected readonly total = computed(() => (this.recurso.hasValue() ? this.recurso.value().totalRegistros : 0));
  protected readonly totalPaginas = computed(() => Math.max(1, Math.ceil(this.total() / this.tamanoPagina)));
}
