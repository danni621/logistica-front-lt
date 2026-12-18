import { HttpClient, httpResource } from '@angular/common/http';
import { Injectable, Signal, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { Ciudad, ConfiguracionTarifas, EnvioDetalle, RegistrarEnvio } from '../domain/modelos';

/**
 * Adaptador HTTP del dominio Envíos: único lugar que conoce las URLs de la API.
 * Las lecturas se exponen como `httpResource` (estado como signals: value, isLoading, error);
 * deben invocarse en contexto de inyección (inicializadores de campo del componente).
 */
@Injectable({ providedIn: 'root' })
export class EnviosApi {
  private readonly http = inject(HttpClient);
  private readonly base = environment.apiUrl;

  ciudadesRecurso() {
    return httpResource<Ciudad[]>(() => `${this.base}/catalogos/ciudades`, { defaultValue: [] });
  }

  configuracionTarifasRecurso() {
    return httpResource<ConfiguracionTarifas>(() => `${this.base}/configuracion/tarifas`);
  }

  detalleRecurso(numeroRemesa: Signal<number>) {
    return httpResource<EnvioDetalle>(() => `${this.base}/envios/${numeroRemesa()}`);
  }

  registrar(envio: RegistrarEnvio): Observable<EnvioDetalle> {
    return this.http.post<EnvioDetalle>(`${this.base}/envios`, envio);
  }
}
