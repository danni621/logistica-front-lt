import { httpResource } from '@angular/common/http';
import { Injectable, Signal } from '@angular/core';
import { environment } from '../../../../environments/environment';
import { EnvioResumen, Pagina, ResolucionEstado } from '../../envios/domain/modelos';

@Injectable({ providedIn: 'root' })
export class ReportesApi {
  /** Se re-ejecuta automáticamente cuando cambia el signal de página. */
  ventasRecurso(pagina: Signal<number>, tamanoPagina: number) {
    return httpResource<Pagina<EnvioResumen>>(() => ({
      url: `${environment.apiUrl}/reportes/ventas`,
      params: { pagina: pagina(), tamanoPagina },
    }));
  }

  resolucionesRecurso() {
    return httpResource<ResolucionEstado[]>(() => `${environment.apiUrl}/facturacion/resoluciones`, { defaultValue: [] });
  }
}
