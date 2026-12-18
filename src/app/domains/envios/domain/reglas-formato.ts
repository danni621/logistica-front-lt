/**
 * Espejo de `ReglasFormato` del dominio .NET. El backend revalida siempre (cero confianza);
 * aquí se usan para guiar al operador en tiempo real.
 */
export type TipoDocumento = 'CC' | 'CE' | 'NIT' | 'PA';

export const TIPOS_DOCUMENTO: { valor: TipoDocumento; etiqueta: string }[] = [
  { valor: 'CC', etiqueta: 'Cédula de ciudadanía' },
  { valor: 'CE', etiqueta: 'Cédula de extranjería' },
  { valor: 'NIT', etiqueta: 'NIT' },
  { valor: 'PA', etiqueta: 'Pasaporte' },
];

export const PATRONES = {
  soloLetras: /^[A-Za-zÁÉÍÓÚáéíóúÜüÑñ]+( [A-Za-zÁÉÍÓÚáéíóúÜüÑñ]+)*$/,
  direccion: /^[A-Za-z0-9ÁÉÍÓÚáéíóúÜüÑñ#\-., ]+$/,
  telefono: /^\d{7,10}$/,
  documento: {
    CC: /^\d{6,10}$/,
    CE: /^\d{6,12}$/,
    NIT: /^\d{9}(-?\d)?$/,
    PA: /^[A-Za-z0-9]{6,15}$/,
  } satisfies Record<TipoDocumento, RegExp>,
} as const;

export const MENSAJES_DOCUMENTO: Record<TipoDocumento, string> = {
  CC: 'Entre 6 y 10 dígitos.',
  CE: 'Entre 6 y 12 dígitos.',
  NIT: '9 dígitos y DV opcional (900123456-7).',
  PA: 'Entre 6 y 15 letras o números.',
};

/** Tipo de filtro de teclado que aplica la directiva `appFiltro` a cada caja de texto. */
export type TipoFiltro = 'letras' | 'digitos' | 'decimal' | 'direccion' | 'alfanumerico' | 'nit';

/** Caracteres individuales permitidos por filtro (se evalúan tecla a tecla). */
export const CARACTER_PERMITIDO: Record<TipoFiltro, RegExp> = {
  letras: /[A-Za-zÁÉÍÓÚáéíóúÜüÑñ ]/,
  digitos: /\d/,
  decimal: /[\d.,]/,
  direccion: /[A-Za-z0-9ÁÉÍÓÚáéíóúÜüÑñ#\-., ]/,
  alfanumerico: /[A-Za-z0-9]/,
  nit: /[\d-]/,
};

export const LONGITUD_MAXIMA = { nombre: 50, direccion: 120, telefono: 10, documento: 15 } as const;
