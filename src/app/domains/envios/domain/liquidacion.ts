import { ConfiguracionTarifas, Liquidacion } from './modelos';

/**
 * Pre-cálculo reactivo de la tarifa (función pura, espejo de `LiquidadorEnvio` en .NET).
 * Es solo informativo para el operador: el backend recalcula y valida al registrar la venta.
 * Los parámetros llegan de la BD vía /api/configuracion/tarifas (sin valores quemados).
 */
export type ResultadoLiquidacion =
  | { estado: 'incompleto' }
  | { estado: 'bloqueado'; motivo: 'volumen' | 'valorDeclarado' | 'sinRango'; mensaje: string; volumenM3: number }
  | { estado: 'ok'; liquidacion: Liquidacion };

export interface EntradaLiquidacion {
  largoM: number | null;
  anchoM: number | null;
  altoM: number | null;
  pesoKg: number | null;
  valorDeclarado: number | null;
}

const redondear = (v: number, decimales = 2) => {
  const f = 10 ** decimales;
  return Math.round((v + Number.EPSILON) * f) / f;
};

export function calcularVolumen(largo: number | null, ancho: number | null, alto: number | null): number | null {
  if (!positivo(largo) || !positivo(ancho) || !positivo(alto)) return null;
  return redondear(largo! * ancho! * alto!, 6);
}

export function liquidar(e: EntradaLiquidacion, p: ConfiguracionTarifas): ResultadoLiquidacion {
  const volumen = calcularVolumen(e.largoM, e.anchoM, e.altoM);
  if (volumen === null || !positivo(e.pesoKg) || !positivo(e.valorDeclarado)) return { estado: 'incompleto' };

  if (volumen > p.limiteVolumenM3) {
    return { estado: 'bloqueado', motivo: 'volumen', volumenM3: volumen,
      mensaje: `El volumen (${volumen} m³) excede el límite de ${p.limiteVolumenM3} m³. La venta será bloqueada.` };
  }
  if (e.valorDeclarado! > p.topeValorDeclarado) {
    return { estado: 'bloqueado', motivo: 'valorDeclarado', volumenM3: volumen,
      mensaje: `El valor declarado supera el tope de $${p.topeValorDeclarado.toLocaleString('es-CO')}. La venta será bloqueada.` };
  }

  // Exceso calculado en milésimas para evitar errores de coma flotante (5.3 - 5 = 0.2999…).
  const exceso = redondear(Math.max(0, e.pesoKg! - p.pesoBaseKg), 3);
  const kgAdicionales = Math.ceil(exceso);
  const valorBruto = p.tarifaBase + kgAdicionales * p.valorKgAdicional;

  const rango = p.rangosValorDeclarado.find((r) => e.valorDeclarado! > r.desde && e.valorDeclarado! <= r.hasta);
  if (!rango) {
    return { estado: 'bloqueado', motivo: 'sinRango', volumenM3: volumen,
      mensaje: 'No hay un rango de recargo configurado para ese valor declarado.' };
  }

  const cargo = redondear((valorBruto * rango.porcentaje) / 100);
  const subtotal = redondear(valorBruto + cargo);
  const iva = redondear((subtotal * p.porcentajeIva) / 100);

  return {
    estado: 'ok',
    liquidacion: {
      volumenM3: volumen,
      kgAdicionales,
      valorBruto: redondear(valorBruto),
      porcentajeValorDeclarado: rango.porcentaje,
      cargoValorDeclarado: cargo,
      subtotal,
      porcentajeIva: p.porcentajeIva,
      iva,
      total: redondear(subtotal + iva),
    },
  };
}

function positivo(v: number | null | undefined): v is number {
  return typeof v === 'number' && Number.isFinite(v) && v > 0;
}
