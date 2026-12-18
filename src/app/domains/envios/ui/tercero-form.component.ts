import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, computed, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AbstractControl, ReactiveFormsModule } from '@angular/forms';
import { FiltroEntradaDirective } from '../../../shared/directivas/filtro-entrada.directive';
import { Ciudad } from '../domain/modelos';
import { MENSAJES_DOCUMENTO, TIPOS_DOCUMENTO, TipoDocumento, TipoFiltro } from '../domain/reglas-formato';
import { FormularioTercero } from './tercero-form';

/**
 * Captura de remitente o destinatario. Se usa `Eager` (no OnPush) porque los Reactive Forms
 * aún no notifican por signals: así los errores aparecen también cuando el padre ejecuta
 * markAllAsTouched() al intentar registrar.
 */
@Component({
  selector: 'app-tercero-form',
  imports: [ReactiveFormsModule, FiltroEntradaDirective],
  changeDetection: ChangeDetectionStrategy.Eager,
  templateUrl: './tercero-form.component.html',
})
export class TerceroFormComponent implements OnInit {
  readonly grupo = input.required<FormularioTercero>();
  readonly titulo = input.required<string>();
  readonly prefijo = input.required<string>();
  readonly ciudades = input.required<Ciudad[]>();
  readonly cargandoCiudades = input(false);

  protected readonly tiposDocumento = TIPOS_DOCUMENTO;
  private readonly tipo = signal<TipoDocumento | ''>('');
  private readonly destroyRef = inject(DestroyRef);

  /** El filtro de teclado del número de documento cambia según el tipo elegido. */
  protected readonly filtroDocumento = computed<TipoFiltro>(() => {
    switch (this.tipo()) {
      case 'PA': return 'alfanumerico';
      case 'NIT': return 'nit';
      default: return 'digitos';
    }
  });
  protected readonly ayudaDocumento = computed(() => {
    const t = this.tipo();
    return t ? MENSAJES_DOCUMENTO[t] : 'Seleccione primero el tipo de documento.';
  });

  ngOnInit(): void {
    const g = this.grupo();
    this.tipo.set(g.controls.tipoDocumento.value);
    g.controls.tipoDocumento.valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((t) => {
      this.tipo.set(t);
      g.controls.numeroDocumento.updateValueAndValidity(); // revalida con el nuevo tipo
    });
  }

  protected id(campo: string) {
    return `${this.prefijo()}-${campo}`;
  }

  protected mostrarError(c: AbstractControl): boolean {
    return c.invalid && (c.touched || c.dirty);
  }

  protected mensaje(c: AbstractControl, etiqueta: string, formato = 'Formato no válido.'): string {
    const e = c.errors ?? {};
    if (e['servidor']) return e['servidor'];
    if (e['required']) return `${etiqueta} es ${etiqueta.startsWith('La ') ? 'obligatoria' : 'obligatorio'}.`;
    if (e['maxlength']) return `Máximo ${e['maxlength'].requiredLength} caracteres.`;
    if (e['documento']) return MENSAJES_DOCUMENTO[e['documento'].tipo as TipoDocumento];
    if (e['pattern']) return formato;
    return 'Valor no válido.';
  }
}
