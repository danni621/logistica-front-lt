import { CurrencyPipe, DatePipe, DecimalPipe } from '@angular/common';
import { Component, input } from '@angular/core';
import { EnvioDetalle, EstadoFactura } from '../domain/modelos';

/** Remesa (guía de transporte): datos completos del envío, sin valores de facturación. */
@Component({
  selector: 'app-documento-remesa',
  imports: [DatePipe, DecimalPipe, CurrencyPipe],
  template: `
    @let e = envio();
    <article class="documento">
      <header class="doc-encabezado">
        <div><span class="logo">▣</span> <strong>Logística Envíos S.A.S.</strong><br /><small>NIT 900.000.000-1</small></div>
        <div class="doc-titulo">
          <span>REMESA (GUÍA) N.º</span>
          <strong class="numero">{{ e.numeroRemesa }}</strong>
          <small>{{ e.fechaRegistro | date: 'dd/MM/yyyy HH:mm' }}</small>
        </div>
      </header>
      <section class="doc-partes">
        <div>
          <h3>Remitente · Origen</h3>
          <p><strong>{{ e.remitente.nombreCompleto }}</strong></p>
          <p>{{ e.remitente.tipoDocumento }} {{ e.remitente.numeroDocumento }}</p>
          <p>{{ e.remitente.direccion }}</p>
          <p>{{ e.remitente.ciudad }}</p>
          <p>Tel. {{ e.remitente.telefono }}</p>
        </div>
        <div>
          <h3>Destinatario · Destino</h3>
          <p><strong>{{ e.destinatario.nombreCompleto }}</strong></p>
          <p>{{ e.destinatario.tipoDocumento }} {{ e.destinatario.numeroDocumento }}</p>
          <p>{{ e.destinatario.direccion }}</p>
          <p>{{ e.destinatario.ciudad }}</p>
          <p>Tel. {{ e.destinatario.telefono }}</p>
        </div>
      </section>
      <table class="doc-tabla">
        <thead><tr><th>Peso</th><th>Dimensiones (L × A × H)</th><th>Volumen</th><th>Valor declarado</th></tr></thead>
        <tbody>
          <tr>
            <td>{{ e.paquete.pesoKg | number: '1.0-3' }} kg</td>
            <td>{{ e.paquete.largoM | number: '1.2-3' }} × {{ e.paquete.anchoM | number: '1.2-3' }} × {{ e.paquete.altoM | number: '1.2-3' }} m</td>
            <td>{{ e.paquete.volumenM3 | number: '1.3-6' }} m³</td>
            <td>{{ e.paquete.valorDeclarado | currency: 'COP' : 'symbol-narrow' : '1.0-0' }}</td>
          </tr>
        </tbody>
      </table>
      <footer class="doc-pie">
        <div class="firma">Firma remitente</div>
        <div class="firma">Recibido por (destinatario)</div>
      </footer>
      <p class="doc-legal">Registró: {{ e.usuarioRegistro }}. Documento soporte del contrato de transporte.</p>
    </article>
  `,
})
export class DocumentoRemesaComponent {
  readonly envio = input.required<EnvioDetalle>();
}

/** Factura de venta: emitida SIEMPRE a nombre del remitente (titularFactura). */
@Component({
  selector: 'app-documento-factura',
  imports: [DatePipe, DecimalPipe, CurrencyPipe],
  template: `
    @let e = envio();
    @let t = e.titularFactura;
    @let l = e.liquidacion;
    <article class="documento">
      <header class="doc-encabezado">
        <div><span class="logo">▣</span> <strong>Logística Envíos S.A.S.</strong><br /><small>NIT 900.000.000-1 · Responsable de IVA</small></div>
        <div class="doc-titulo">
          <span>FACTURA ELECTRÓNICA DE VENTA N.º</span>
          <strong class="numero">{{ e.factura?.numeroFactura ?? 'Sin numeración' }}</strong>
          <small>{{ e.fechaRegistro | date: 'dd/MM/yyyy HH:mm' }} · Remesa {{ e.numeroRemesa }}</small>
          @if (e.factura?.esContingencia) { <span class="sello contingencia">CONTINGENCIA</span> }
          @if (e.factura; as f) { <span class="sello" [class]="f.estado">{{ estados[f.estado] }}</span> }
        </div>
      </header>
      <section class="doc-partes una">
        <div>
          <h3>Adquiriente (remitente)</h3>
          <p><strong>{{ t.nombreCompleto }}</strong> — {{ t.tipoDocumento }} {{ t.numeroDocumento }}</p>
          <p>{{ t.direccion }}, {{ t.ciudad }} · Tel. {{ t.telefono }}</p>
        </div>
      </section>
      <table class="doc-tabla">
        <thead><tr><th>Concepto</th><th class="num">Valor</th></tr></thead>
        <tbody>
          <tr>
            <td>Servicio de transporte remesa {{ e.numeroRemesa }}: {{ e.remitente.ciudad }} → {{ e.destinatario.ciudad }}
              ({{ e.paquete.pesoKg | number: '1.0-3' }} kg{{ l.kgAdicionales > 0 ? ', ' + l.kgAdicionales + ' kg adicional(es)' : '' }})</td>
            <td class="num">{{ l.valorBruto | currency: 'COP' : 'symbol-narrow' : '1.2-2' }}</td>
          </tr>
          <tr>
            <td>Recargo por valor declarado ({{ l.porcentajeValorDeclarado | number: '1.1-2' }} % sobre
              {{ e.paquete.valorDeclarado | currency: 'COP' : 'symbol-narrow' : '1.0-0' }} declarados)</td>
            <td class="num">{{ l.cargoValorDeclarado | currency: 'COP' : 'symbol-narrow' : '1.2-2' }}</td>
          </tr>
        </tbody>
        <tfoot>
          <tr><td>Subtotal (valor bruto + recargo)</td><td class="num">{{ l.subtotal | currency: 'COP' : 'symbol-narrow' : '1.2-2' }}</td></tr>
          <tr><td>IVA {{ l.porcentajeIva | number: '1.0-2' }} %</td><td class="num">{{ l.iva | currency: 'COP' : 'symbol-narrow' : '1.2-2' }}</td></tr>
          <tr class="total"><td>TOTAL A PAGAR</td><td class="num">{{ l.total | currency: 'COP' : 'symbol-narrow' : '1.2-2' }}</td></tr>
        </tfoot>
      </table>
      @if (e.factura; as f) {
        <p class="doc-legal">
          Autorización de numeración de facturación electrónica DIAN N.º {{ f.numeroResolucion }}
          del {{ f.vigenciaDesde | date: 'dd/MM/yyyy' : 'UTC' }}, prefijo {{ f.prefijo }}, rango {{ f.rangoDesde }} al {{ f.rangoHasta }},
          vigente hasta el {{ f.vigenciaHasta | date: 'dd/MM/yyyy' : 'UTC' }}{{ f.esContingencia ? ' (resolución de contingencia)' : '' }}.
          CUFE: se asigna cuando la DIAN valida el documento.
        </p>
      }
      <p class="doc-legal">Factura emitida a nombre del remitente. Representación gráfica para el ejercicio técnico.</p>
    </article>
  `,
})
export class DocumentoFacturaComponent {
  readonly envio = input.required<EnvioDetalle>();
  protected readonly estados: Record<EstadoFactura, string> = {
    PendienteDian: 'Pendiente de validación DIAN',
    Aceptada: 'Validada por la DIAN',
    Rechazada: 'Rechazada por la DIAN',
  };
}
