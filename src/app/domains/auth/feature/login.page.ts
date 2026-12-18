import { Component, inject, input, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthStore } from '../../../core/auth/auth.store';
import { esProblema } from '../../../core/http/interceptores';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule],
  template: `
    <div class="fondo">
      <form class="tarjeta login" [formGroup]="form" (ngSubmit)="ingresar()" novalidate>
        <div class="marca"><span class="logo">▣</span> Logística <strong>Envíos</strong></div>
        <h1>Iniciar sesión</h1>
        <p class="sub">Admisión, liquidación y facturación de envíos</p>

        @if (expirada()) {
          <div class="alerta advertencia">Su sesión expiró. Ingrese nuevamente.</div>
        }
        @if (error(); as e) {
          <div class="alerta error" role="alert">{{ e }}</div>
        }

        <div class="campo">
          <label for="usuario">Usuario</label>
          <input id="usuario" formControlName="usuario" autocomplete="username" />
        </div>
        <div class="campo">
          <label for="contrasena">Contraseña</label>
          <input id="contrasena" type="password" formControlName="contrasena" autocomplete="current-password" />
        </div>
        <button type="submit" class="btn btn-primario bloque" [disabled]="cargando() || form.invalid">
          {{ cargando() ? 'Validando…' : 'Ingresar' }}
        </button>
      </form>
    </div>
  `,
  styles: `
    .fondo { min-height: 100vh; display: grid; place-items: center; padding: 1rem;
      background: radial-gradient(circle at 20% 10%, #2b4cc4 0, var(--c-primario) 45%, #0b1533 100%); }
    .login { width: min(400px, 100%); display: grid; gap: .9rem; }
    .marca { font-size: 1.05rem; color: var(--c-primario); }
    .logo { color: var(--c-acento); }
    h1 { margin: .25rem 0 0; }
    .sub { margin: 0 0 .5rem; color: var(--c-texto-suave); }
  `,
})
export class LoginPage {
  /** Query params (?expirada=1&volverA=/ruta) vía withComponentInputBinding. */
  readonly expirada = input<string | undefined>();
  readonly volverA = input<string | undefined>();

  private readonly auth = inject(AuthStore);
  private readonly router = inject(Router);
  protected readonly cargando = signal(false);
  protected readonly error = signal<string | null>(null);

  protected readonly form = inject(NonNullableFormBuilder).group({
    usuario: ['', Validators.required],
    contrasena: ['', Validators.required],
  });

  protected async ingresar(): Promise<void> {
    if (this.form.invalid) return;
    this.cargando.set(true);
    this.error.set(null);
    try {
      const { usuario, contrasena } = this.form.getRawValue();
      await this.auth.iniciarSesion(usuario, contrasena);
      const destino = this.volverA();
      await this.router.navigateByUrl(destino?.startsWith('/') ? destino : '/envios/nuevo');
    } catch (e) {
      this.error.set(esProblema(e) && e.status === 401 ? 'Usuario o contraseña incorrectos.'
        : esProblema(e) && e.status === 0 ? 'No hay conexión con el servidor.' : 'No fue posible iniciar sesión.');
      this.form.controls.contrasena.reset();
    } finally {
      this.cargando.set(false);
    }
  }
}
