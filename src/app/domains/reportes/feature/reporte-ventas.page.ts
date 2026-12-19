import { CurrencyPipe, DatePipe, DecimalPipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { EstadoResolucion } from '../../envios/domain/modelos';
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
      <button type="button" class="btn btn-secundario" (click)="recurso.reload(); resolucionesRecurso.reload()">↻ Actualizar</button>
    </div>

    @if (resoluciones().length) {
      <section class="tarjeta resoluciones" aria-label="Resoluciones DIAN">
        <h2>Numeración DIAN</h2>
        <div class="lista">
          @for (r of resoluciones(); track r.numeroResolucion) {
            <div class="resolucion" [class.en-uso]="r.estado === 'EnUso'" [class.alerta]="r.alerta">
              <div class="fila">
                <strong>{{ r.prefijo }}</strong>
                <span class="chip" [class]="r.estado">{{ etiquetas[r.estado] }}</span>
                @if (r.esContingencia) { <span class="chip contingencia">Contingencia</span> }
              </div>
              <small>Res. {{ r.numeroResolucion }} · {{ r.rangoDesde | number }}–{{ r.rangoHasta | number }} · vence {{ r.vigenciaHasta | date: 'dd/MM/yyyy' : 'UTC' }}</small>
              <div class="barra" role="progressbar" [attr.aria-valuenow]="r.porcentajeConsumo" aria-valuemin="0" aria-valuemax="100">
                <span [style.width.%]="r.porcentajeConsumo"></span>
              </div>
              <small>{{ r.porcentajeConsumo | number: '1.0-2' }} % usado · {{ r.disponibles | number }} disponibles</small>
              @if (r.alerta) {
                <small class="aviso">{{ r.esContingencia ? 'Facturando con contingencia: gestione una nueva resolución.' : 'Consumo alto o vencimiento cercano: gestione una nueva resolución.' }}</small>
              }
            </div>
          }
        </div>
      </section>
    }

    <div class="tarjeta sin-relleno">
      <div class="tabla-scroll">
        <table class="grid">
          <thead>
            <tr>
              <th>N.º guía (remesa)</th>
              <th>N.º factura</th>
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
                <td>{{ v.numeroFactura ?? '—' }}</td>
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
                <td colspan="9" class="vacio">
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
    .resoluciones { margin-bottom: 1rem; }
    .resoluciones h2 { margin: 0 0 .75rem; font-size: 1rem; }
    .lista { display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: .75rem; }
    .resolucion { border: 1px solid var(--c-borde); border-radius: 10px; padding: .75rem; display: grid; gap: .35rem; }
    .resolucion.en-uso { border-color: var(--c-primario); box-shadow: inset 4px 0 0 var(--c-primario); }
    .resolucion.alerta { border-color: var(--c-advertencia); box-shadow: inset 4px 0 0 var(--c-advertencia); }
    .fila { display: flex; gap: .4rem; align-items: center; }
    .chip { font-size: .72rem; padding: .1rem .5rem; border-radius: 99px; background: #eef1f8; color: var(--c-texto-suave); }
    .chip.EnUso { background: var(--c-primario); color: #fff; }
    .chip.Agotada, .chip.Vencida, .chip.Inactiva { background: #fdecee; color: #8a1c26; }
    .chip.contingencia { background: #fff6dd; color: #6b4b00; }
    .barra { height: 8px; background: #eef1f8; border-radius: 99px; overflow: hidden; }
    .barra span { display: block; height: 100%; background: var(--c-primario); }
    .alerta .barra span { background: var(--c-advertencia); }
    .resolucion small { color: var(--c-texto-suave); }
    .resolucion small.aviso { color: #6b4b00; font-weight: 600; }
    .paginador { display: flex; justify-content: flex-end; align-items: center; gap: .75rem; padding: .75rem 1rem;
      border-top: 1px solid var(--c-borde); }
  `,
})
export class ReporteVentasPage {
  protected readonly pagina = signal(1);
  protected readonly tamanoPagina = 20;

  private readonly api = inject(ReportesApi);
  protected readonly recurso = this.api.ventasRecurso(this.pagina, this.tamanoPagina);
  protected readonly resolucionesRecurso = this.api.resolucionesRecurso();
  protected readonly resoluciones = computed(() => (this.resolucionesRecurso.hasValue() ? this.resolucionesRecurso.value() : []));
  protected readonly etiquetas: Record<EstadoResolucion, string> = {
    EnUso: 'En uso', Disponible: 'En espera', Agotada: 'Agotada', Vencida: 'Vencida', NoVigenteAun: 'Aún no vigente', Inactiva: 'Inactiva',
  };

  protected readonly filas = computed(() => (this.recurso.hasValue() ? this.recurso.value().items : []));
  protected readonly total = computed(() => (this.recurso.hasValue() ? this.recurso.value().totalRegistros : 0));
  protected readonly totalPaginas = computed(() => Math.max(1, Math.ceil(this.total() / this.tamanoPagina)));
}
