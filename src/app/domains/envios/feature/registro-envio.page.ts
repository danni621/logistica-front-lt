import { CurrencyPipe, DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, effect, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { AbstractControl, NonNullableFormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { ProblemaApi, esProblema } from '../../../core/http/interceptores';
import { NotificacionStore } from '../../../core/notificaciones/notificacion.store';
import { FiltroEntradaDirective } from '../../../shared/directivas/filtro-entrada.directive';
import { EnviosApi } from '../data-access/envios.api';
import { calcularVolumen, liquidar } from '../domain/liquidacion';
import { RegistrarEnvio, Tercero } from '../domain/modelos';
import { TipoDocumento } from '../domain/reglas-formato';
import { crearFormularioTercero, FormularioTercero } from '../ui/tercero-form';
import { TerceroFormComponent } from '../ui/tercero-form.component';

const CLAVE_BORRADOR = 'logistica.borrador-envio';
const aNumero = (v: string): number | null => (v.trim() === '' || Number.isNaN(Number(v)) ? null : Number(v));
const positivo = (c: AbstractControl): ValidationErrors | null => {
  const n = aNumero(String(c.value ?? ''));
  return n === null || n > 0 ? null : { positivo: true };
};

/**
 * HU-02 + HU-03: registro del envío con validación estricta y liquidación reactiva.
 *
 * Flujo reactivo:
 *   valueChanges del paquete ──toSignal──▶ paquete() ──computed──▶ entrada() ──computed──▶ resultado()
 *   httpResource(configuración en BD) ──▶ config() ───────────────────────────────┘
 *   effect: revalida el formulario cuando llegan/cambian los parámetros y guarda el borrador.
 */
@Component({
  selector: 'app-registro-envio',
  imports: [ReactiveFormsModule, TerceroFormComponent, FiltroEntradaDirective, CurrencyPipe, DecimalPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './registro-envio.page.html',
  styleUrl: './registro-envio.page.scss',
})
export class RegistroEnvioPage {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly api = inject(EnviosApi);
  private readonly router = inject(Router);
  private readonly notificaciones = inject(NotificacionStore);

  // ---------- Datos remotos como signals (httpResource: API estable en Angular 22) ----------
  protected readonly configRecurso = this.api.configuracionTarifasRecurso();
  protected readonly ciudadesRecurso = this.api.ciudadesRecurso();
  // value() lanza si el recurso está en error: se protege con hasValue().
  protected readonly ciudades = computed(() => (this.ciudadesRecurso.hasValue() ? this.ciudadesRecurso.value() : []));
  protected readonly config = computed(() => (this.configRecurso.hasValue() ? this.configRecurso.value() : null));

  // ---------- Formulario ----------
  protected readonly form = this.fb.group({
    remitente: crearFormularioTercero(this.fb),
    destinatario: crearFormularioTercero(this.fb),
    paquete: this.fb.group(
      {
        largoM: this.fb.control('', [Validators.required, positivo]),
        anchoM: this.fb.control('', [Validators.required, positivo]),
        altoM: this.fb.control('', [Validators.required, positivo]),
        pesoKg: this.fb.control('', [Validators.required, positivo]),
        valorDeclarado: this.fb.control('', [Validators.required, positivo, (c: AbstractControl) => this.validarTope(c)]),
      },
      { validators: (g: AbstractControl) => this.validarVolumen(g) },
    ),
  });

  // ---------- Estado reactivo ----------
  private readonly paquete = toSignal(this.form.controls.paquete.valueChanges, {
    initialValue: this.form.controls.paquete.getRawValue(),
  });
  private readonly estadoFormulario = toSignal(this.form.statusChanges, { initialValue: this.form.status });

  protected readonly entrada = computed(() => {
    const p = this.paquete();
    return {
      largoM: aNumero(p.largoM ?? ''),
      anchoM: aNumero(p.anchoM ?? ''),
      altoM: aNumero(p.altoM ?? ''),
      pesoKg: aNumero(p.pesoKg ?? ''),
      valorDeclarado: aNumero(p.valorDeclarado ?? ''),
    };
  });
  protected readonly volumen = computed(() => calcularVolumen(this.entrada().largoM, this.entrada().anchoM, this.entrada().altoM));
  protected readonly resultado = computed(() => {
    const c = this.config();
    return c ? liquidar(this.entrada(), c) : ({ estado: 'incompleto' } as const);
  });
  protected readonly liquidacion = computed(() => {
    const r = this.resultado();
    return r.estado === 'ok' ? r.liquidacion : null;
  });

  protected readonly enviando = signal(false);
  protected readonly problema = signal<ProblemaApi | null>(null);
  protected readonly puedeRegistrar = computed(
    () => this.estadoFormulario() === 'VALID' && this.resultado().estado === 'ok' && !this.enviando(),
  );

  constructor() {
    this.restaurarBorrador();

    // Cuando llegan (o se recargan) los parámetros de BD, los validadores de tope/volumen cambian.
    effect(() => {
      this.config();
      this.form.controls.paquete.controls.valorDeclarado.updateValueAndValidity({ emitEvent: false });
      this.form.controls.paquete.updateValueAndValidity();
    });

    // Borrador en sessionStorage: si la sesión expira a mitad de la captura, no se pierde lo digitado.
    const valorFormulario = toSignal(this.form.valueChanges);
    effect(() => {
      const v = valorFormulario();
      if (v) sessionStorage.setItem(CLAVE_BORRADOR, JSON.stringify(v));
    });
  }

  protected async registrar(): Promise<void> {
    this.problema.set(null);
    this.form.markAllAsTouched();
    if (!this.puedeRegistrar()) {
      this.notificaciones.advertencia(
        this.resultado().estado === 'bloqueado'
          ? 'La venta está bloqueada por una regla de negocio. Revise el resumen de liquidación.'
          : 'Revise los campos marcados en rojo.');
      return;
    }

    this.enviando.set(true);
    try {
      const envio = await firstValueFrom(this.api.registrar(this.construirSolicitud()));
      sessionStorage.removeItem(CLAVE_BORRADOR);
      this.notificaciones.exito(`Venta registrada. Remesa N.º ${envio.numeroRemesa}`);
      await this.router.navigate(['/envios', envio.numeroRemesa], { state: { envio } });
    } catch (e) {
      if (esProblema(e)) this.aplicarProblema(e);
    } finally {
      this.enviando.set(false);
    }
  }

  protected limpiar(): void {
    this.form.reset();
    this.problema.set(null);
    sessionStorage.removeItem(CLAVE_BORRADOR);
  }

  protected grupo(nombre: 'remitente' | 'destinatario'): FormularioTercero {
    return this.form.controls[nombre];
  }

  protected errorPaquete(campo: 'largoM' | 'anchoM' | 'altoM' | 'pesoKg' | 'valorDeclarado'): string | null {
    const c = this.form.controls.paquete.controls[campo];
    if (!(c.touched || c.dirty) || !c.errors) return null;
    if (c.errors['servidor']) return c.errors['servidor'];
    if (c.errors['required']) return 'Obligatorio.';
    if (c.errors['positivo']) return 'Debe ser mayor que 0.';
    if (c.errors['tope']) return `Máximo ${c.errors['tope'].toLocaleString('es-CO')} COP.`;
    return 'Valor no válido.';
  }

  // ---------- Validadores dependientes de la parametrización ----------

  private validarTope(c: AbstractControl): ValidationErrors | null {
    const tope = this.config?.()?.topeValorDeclarado; // el form se crea antes que el computed
    const n = aNumero(String(c.value ?? ''));
    return tope && n !== null && n > tope ? { tope } : null;
  }

  private validarVolumen(g: AbstractControl): ValidationErrors | null {
    const limite = this.config?.()?.limiteVolumenM3;
    const v = calcularVolumen(aNumero(g.get('largoM')?.value ?? ''), aNumero(g.get('anchoM')?.value ?? ''),
      aNumero(g.get('altoM')?.value ?? ''));
    return limite && v !== null && v > limite ? { volumen: { volumen: v, limite } } : null;
  }

  // ---------- Mapeos ----------

  private construirSolicitud(): RegistrarEnvio {
    const v = this.form.getRawValue();
    const e = this.entrada();
    return {
      remitente: this.aTercero(v.remitente),
      destinatario: this.aTercero(v.destinatario),
      paquete: { largoM: e.largoM!, anchoM: e.anchoM!, altoM: e.altoM!, pesoKg: e.pesoKg!, valorDeclarado: e.valorDeclarado! },
    };
  }

  private aTercero(t: ReturnType<FormularioTercero['getRawValue']>): Tercero {
    const opcional = (s: string) => (s.trim() === '' ? null : s.trim());
    return {
      tipoDocumento: t.tipoDocumento as TipoDocumento,
      numeroDocumento: t.numeroDocumento.trim(),
      primerNombre: t.primerNombre.trim(),
      segundoNombre: opcional(t.segundoNombre),
      primerApellido: t.primerApellido.trim(),
      segundoApellido: opcional(t.segundoApellido),
      codigoCiudad: t.codigoCiudad,
      direccion: t.direccion.trim(),
      telefono: t.telefono.trim(),
    };
  }

  /** 400 → marca cada campo con el error que devolvió el servidor; 422 → aviso de regla de negocio. */
  private aplicarProblema(p: ProblemaApi): void {
    this.problema.set(p);
    for (const [ruta, mensajes] of Object.entries(p.errors ?? {})) {
      const control = this.form.get(ruta);
      if (control) {
        control.setErrors({ ...(control.errors ?? {}), servidor: mensajes.join(' ') });
        control.markAsTouched();
      }
    }
  }

  private restaurarBorrador(): void {
    try {
      const crudo = sessionStorage.getItem(CLAVE_BORRADOR);
      if (crudo) this.form.patchValue(JSON.parse(crudo));
    } catch {
      sessionStorage.removeItem(CLAVE_BORRADOR);
    }
  }
}
