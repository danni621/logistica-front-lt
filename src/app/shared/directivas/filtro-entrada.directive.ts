import { Directive, ElementRef, inject, input } from '@angular/core';
import { NgControl } from '@angular/forms';
import { CARACTER_PERMITIDO, TipoFiltro } from '../../domains/envios/domain/reglas-formato';

/**
 * Control estricto de teclado por caja de texto:
 * 1) bloquea en `beforeinput` cada carácter no permitido (el usuario ni siquiera lo ve aparecer);
 * 2) sanea en `input` lo que llegue por pegado, autocompletado o arrastre;
 * 3) en decimales normaliza la coma a punto y admite un solo separador.
 *
 * Uso: <input appFiltro="letras" formControlName="primerNombre">
 */
@Directive({
  selector: 'input[appFiltro]',
  host: {
    '(beforeinput)': 'alEscribir($event)',
    '(input)': 'alCambiar()',
    '[attr.inputmode]': 'modoTeclado()',
    autocomplete: 'off',
  },
})
export class FiltroEntradaDirective {
  readonly tipo = input.required<TipoFiltro>({ alias: 'appFiltro' });
  readonly decimales = input(3);

  private readonly el = inject<ElementRef<HTMLInputElement>>(ElementRef);
  private readonly control = inject(NgControl, { optional: true, self: true });

  protected modoTeclado(): string {
    return { digitos: 'numeric', decimal: 'decimal', nit: 'numeric' }[this.tipo() as string] ?? 'text';
  }

  protected alEscribir(e: InputEvent): void {
    if (e.inputType !== 'insertText' || !e.data) return; // pegado/borrado: se sanea en alCambiar
    const permitido = CARACTER_PERMITIDO[this.tipo()];
    if ([...e.data].some((c) => !permitido.test(c))) {
      e.preventDefault();
      return;
    }
    if (this.tipo() === 'decimal' && /[.,]/.test(e.data) && /[.,]/.test(this.el.nativeElement.value)) {
      e.preventDefault(); // un solo separador decimal
    }
  }

  protected alCambiar(): void {
    const actual = this.el.nativeElement.value;
    const limpio = this.sanear(actual);
    if (limpio !== actual) {
      this.el.nativeElement.value = limpio;
      this.control?.control?.setValue(limpio);
    }
  }

  private sanear(valor: string): string {
    const permitido = CARACTER_PERMITIDO[this.tipo()];
    let limpio = [...valor].filter((c) => permitido.test(c)).join('');

    if (this.tipo() === 'letras') limpio = limpio.replace(/^ +/, '').replace(/ {2,}/g, ' ');
    if (this.tipo() === 'decimal') {
      limpio = limpio.replace(',', '.');
      const [entero, ...resto] = limpio.split('.');
      limpio = resto.length ? `${entero}.${resto.join('').replace(/[.,]/g, '').slice(0, this.decimales())}` : entero;
    }
    return limpio;
  }
}
