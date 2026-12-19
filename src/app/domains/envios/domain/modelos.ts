import { TipoDocumento } from './reglas-formato';

// Contratos con la API (mismos nombres que los DTO de Application en .NET, en camelCase).

export interface Ciudad {
  codigo: string;
  nombre: string;
  departamento: string;
}

export interface RangoValorDeclarado {
  desde: number; // exclusivo
  hasta: number; // inclusivo
  porcentaje: number; // en puntos (1.5 = 1,5 %)
}

export interface ConfiguracionTarifas {
  tarifaBase: number;
  pesoBaseKg: number;
  valorKgAdicional: number;
  topeValorDeclarado: number;
  limiteVolumenM3: number;
  porcentajeIva: number;
  rangosValorDeclarado: RangoValorDeclarado[];
}

export interface Tercero {
  tipoDocumento: TipoDocumento;
  numeroDocumento: string;
  primerNombre: string;
  segundoNombre: string | null;
  primerApellido: string;
  segundoApellido: string | null;
  codigoCiudad: string;
  direccion: string;
  telefono: string;
}

export interface Paquete {
  largoM: number;
  anchoM: number;
  altoM: number;
  pesoKg: number;
  valorDeclarado: number;
}

export interface RegistrarEnvio {
  remitente: Tercero;
  destinatario: Tercero;
  paquete: Paquete;
}

export interface Liquidacion {
  volumenM3: number;
  kgAdicionales: number;
  valorBruto: number;
  porcentajeValorDeclarado: number;
  cargoValorDeclarado: number;
  subtotal: number;
  porcentajeIva: number;
  iva: number;
  total: number;
}

export interface TerceroDetalle extends Omit<Tercero, 'tipoDocumento'> {
  tipoDocumento: string;
  nombreCompleto: string;
  ciudad: string;
}

export type EstadoFactura = 'PendienteDian' | 'Aceptada' | 'Rechazada';

export interface Factura {
  numeroFactura: string;
  prefijo: string;
  numero: number;
  numeroResolucion: string;
  rangoDesde: number;
  rangoHasta: number;
  vigenciaDesde: string; // yyyy-MM-dd
  vigenciaHasta: string;
  esContingencia: boolean;
  estado: EstadoFactura;
}

export type EstadoResolucion = 'EnUso' | 'Disponible' | 'Agotada' | 'Vencida' | 'NoVigenteAun' | 'Inactiva';

export interface ResolucionEstado {
  numeroResolucion: string;
  prefijo: string;
  rangoDesde: number;
  rangoHasta: number;
  ultimoNumeroUsado: number;
  disponibles: number;
  porcentajeConsumo: number;
  vigenciaDesde: string;
  vigenciaHasta: string;
  activa: boolean;
  esContingencia: boolean;
  estado: EstadoResolucion;
  alerta: boolean;
}

export interface EnvioDetalle {
  numeroRemesa: number;
  fechaRegistro: string;
  usuarioRegistro: string;
  remitente: TerceroDetalle;
  destinatario: TerceroDetalle;
  paquete: Paquete & { volumenM3: number };
  liquidacion: Liquidacion;
  titularFactura: TerceroDetalle;
  factura: Factura | null;
}

export interface EnvioResumen {
  numeroRemesa: number;
  numeroFactura: string | null;
  fechaRegistro: string;
  ciudadOrigen: string;
  direccionOrigen: string;
  ciudadDestino: string;
  direccionDestino: string;
  pesoKg: number;
  valorDeclarado: number;
  total: number;
}

export interface Pagina<T> {
  items: T[];
  pagina: number;
  tamanoPagina: number;
  totalRegistros: number;
}
