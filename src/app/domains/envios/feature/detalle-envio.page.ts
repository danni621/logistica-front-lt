import { CurrencyPipe } from '@angular/common';
import { Component, computed, inject, input, linkedSignal, numberAttribute } from '@angular/core';
import { RouterLink } from '@angular/router';
import { EnviosApi } from '../data-access/envios.api';
import { DocumentoFacturaComponent, DocumentoRemesaComponent } from '../ui/documentos.component';

export type TipoDocumentoImpresion = 'remesa' | 'factura';

/**
 * HU-04 (confirmación con 'Imprimir Remesa' y 'Generar Factura') y destino de las acciones
 * 'Imprimir Guía' / 'Imprimir Factura' del reporte (HU-05) mediante ?documento=remesa|factura.
 * Los datos se consultan siempre al backend por número de remesa (fuente de verdad).
 */
@Component({
  selector: 'app-detalle-envio',
  imports: [RouterLink, CurrencyPipe, DocumentoRemesaComponent, DocumentoFacturaComponent],
  template: `
    @if (recurso.isLoading()) {
      <p class="cargando">Consultando la remesa…</p>
    } @else if (recurso.error()) {
      <div class="alerta error">No se encontró la remesa {{ numeroRemesa() }}. <a routerLink="/envios/nuevo">Volver</a></div>
    } @else if (envio(); as e) {
      <section class="tarjeta confirmacion no-imprimir">
        <div>
          <p class="etiqueta">Venta registrada correctamente</p>
          <h1>Remesa N.º <span class="numero">{{ e.numeroRemesa }}</span></h1>
          <p>{{ e.remitente.ciudad }} → {{ e.destinatario.ciudad }} · Total
            <strong>{{ e.liquidacion.total | currency: 'COP' : 'symbol-narrow' : '1.2-2' }}</strong></p>
        </div>
        <div class="acciones">
          <button type="button" class="btn" [class.btn-primario]="vista() === 'remesa'" (click)="vista.set('remesa')">Imprimir Remesa</button>
          <button type="button" class="btn" [class.btn-primario]="vista() === 'factura'" (click)="vista.set('factura')">Generar Factura</button>
          <a class="btn btn-secundario" routerLink="/envios/nuevo">Nuevo envío</a>
        </div>
      </section>

      @if (vista(); as v) {
        <div class="barra-impresion no-imprimir">
          <span>Vista previa: <strong>{{ v === 'remesa' ? 'Remesa (guía)' : 'Factura de venta' }}</strong></span>
          <button type="button" class="btn btn-primario" (click)="imprimir()">🖨 Imprimir</button>
          <button type="button" class="btn btn-secundario" (click)="vista.set(null)">Cerrar</button>
        </div>
        <div class="zona-impresion">
          @if (v === 'remesa') { <app-documento-remesa [envio]="e" /> } @else { <app-documento-factura [envio]="e" /> }
        </div>
      }
    }
  `,
  styles: `
    .confirmacion { display: flex; justify-content: space-between; align-items: center; gap: 1rem; flex-wrap: wrap;
      border-left: 6px solid var(--c-exito); margin-bottom: 1rem; }
    .confirmacion h1 { margin: .2rem 0; }
    .etiqueta { margin: 0; color: var(--c-exito); font-weight: 600; text-transform: uppercase; font-size: .8rem; letter-spacing: .05em; }
    .numero { color: var(--c-primario); font-variant-numeric: tabular-nums; }
    .acciones { display: flex; gap: .5rem; flex-wrap: wrap; }
    .barra-impresion { display: flex; align-items: center; gap: .75rem; margin-bottom: .75rem; }
    .barra-impresion span { flex: 1; }
    .cargando { color: var(--c-texto-suave); }
  `,
})
export class DetalleEnvioPage {
  /** Parámetro de ruta :numeroRemesa (withComponentInputBinding). */
  readonly numeroRemesa = input.required({ transform: numberAttribute });
  /** Query param opcional ?documento=remesa|factura (desde el reporte). */
  readonly documento = input<TipoDocumentoImpresion | undefined>();

  protected readonly recurso = inject(EnviosApi).detalleRecurso(this.numeroRemesa);
  protected readonly envio = computed(() => (this.recurso.hasValue() ? this.recurso.value() : null));

  /** Vista inicial según ?documento=…; luego el usuario la cambia con los botones. */
  protected readonly vista = linkedSignal<TipoDocumentoImpresion | null>(() => this.documento() ?? null);

  protected imprimir(): void {
    window.print();
  }
}
