import { AbstractControl, NonNullableFormBuilder, ValidationErrors, ValidatorFn, Validators } from '@angular/forms';
import { LONGITUD_MAXIMA, PATRONES, TipoDocumento } from '../domain/reglas-formato';

/** Valida el número de documento según el tipo elegido en la casilla hermana. */
const documentoSegunTipo: ValidatorFn = (control: AbstractControl): ValidationErrors | null => {
  const tipo = control.parent?.get('tipoDocumento')?.value as TipoDocumento | '';
  const valor = String(control.value ?? '').trim();
  if (!tipo || !valor) return null;
  return PATRONES.documento[tipo].test(valor) ? null : { documento: { tipo } };
};

const nombre = (obligatorio: boolean) => [
  ...(obligatorio ? [Validators.required] : []),
  Validators.maxLength(LONGITUD_MAXIMA.nombre),
  Validators.pattern(PATRONES.soloLetras),
];

/** Fábrica del sub-formulario de remitente/destinatario (mismas reglas que el backend). */
export function crearFormularioTercero(fb: NonNullableFormBuilder) {
  return fb.group({
    tipoDocumento: fb.control<TipoDocumento | ''>('', Validators.required),
    numeroDocumento: fb.control('', [Validators.required, documentoSegunTipo]),
    primerNombre: fb.control('', nombre(true)),
    segundoNombre: fb.control('', nombre(false)),
    primerApellido: fb.control('', nombre(true)),
    segundoApellido: fb.control('', nombre(false)),
    codigoCiudad: fb.control('', Validators.required),
    direccion: fb.control('', [Validators.required, Validators.maxLength(LONGITUD_MAXIMA.direccion), Validators.pattern(PATRONES.direccion)]),
    telefono: fb.control('', [Validators.required, Validators.pattern(PATRONES.telefono)]),
  });
}

export type FormularioTercero = ReturnType<typeof crearFormularioTercero>;
