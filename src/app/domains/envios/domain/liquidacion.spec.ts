import { describe, expect, it } from 'vitest';
import { liquidar } from './liquidacion';
import { ConfiguracionTarifas } from './modelos';

const parametros: ConfiguracionTarifas = {
  tarifaBase: 45000,
  pesoBaseKg: 5,
  valorKgAdicional: 2000,
  topeValorDeclarado: 1500000,
  limiteVolumenM3: 1.2,
  porcentajeIva: 19,
  rangosValorDeclarado: [
    { desde: 0, hasta: 100000, porcentaje: 1 },
    { desde: 100000, hasta: 500000, porcentaje: 1.5 },
    { desde: 500000, hasta: 750000, porcentaje: 2.5 },
    { desde: 750000, hasta: 1000000, porcentaje: 3 },
    { desde: 1000000, hasta: 1500000, porcentaje: 4 },
  ],
};

describe('liquidar (pre-cálculo reactivo)', () => {
  it.each([
    [4, 0.4, 0.3, 0.2, 80000, 45000, 450, 45450, 8635.5, 54085.5],
    [8, 0.5, 0.5, 0.4, 600000, 51000, 1275, 52275, 9932.25, 62207.25],
    [15, 1, 1, 1, 1200000, 65000, 2600, 67600, 12844, 80444],
  ])('ejemplo oficial peso %s kg', (pesoKg, largoM, anchoM, altoM, valorDeclarado, bruto, cargo, subtotal, iva, total) => {
    const r = liquidar({ pesoKg, largoM, anchoM, altoM, valorDeclarado }, parametros);
    expect(r.estado).toBe('ok');
    if (r.estado !== 'ok') return;
    expect(r.liquidacion).toMatchObject({ valorBruto: bruto, cargoValorDeclarado: cargo, subtotal, iva, total });
  });

  it('bloquea valor declarado de 1.500.001', () => {
    const r = liquidar({ pesoKg: 4, largoM: 0.4, anchoM: 0.3, altoM: 0.2, valorDeclarado: 1500001 }, parametros);
    expect(r).toMatchObject({ estado: 'bloqueado', motivo: 'valorDeclarado' });
  });

  it('bloquea volumen de 1.35 m³', () => {
    const r = liquidar({ pesoKg: 4, largoM: 1.5, anchoM: 1, altoM: 0.9, valorDeclarado: 80000 }, parametros);
    expect(r).toMatchObject({ estado: 'bloqueado', motivo: 'volumen', volumenM3: 1.35 });
  });

  it('cobra la fracción de kg adicional como kg completo', () => {
    const r = liquidar({ pesoKg: 5.3, largoM: 0.4, anchoM: 0.3, altoM: 0.2, valorDeclarado: 80000 }, parametros);
    expect(r.estado === 'ok' && r.liquidacion.valorBruto).toBe(47000);
  });

  it('permite exactamente 1.2 m³ y el tope exacto', () => {
    const r = liquidar({ pesoKg: 4, largoM: 1.2, anchoM: 1, altoM: 1, valorDeclarado: 1500000 }, parametros);
    expect(r.estado).toBe('ok');
  });

  it('queda incompleto si falta un dato', () => {
    expect(liquidar({ pesoKg: null, largoM: 1, anchoM: 1, altoM: 1, valorDeclarado: 1 }, parametros).estado).toBe('incompleto');
  });
});
