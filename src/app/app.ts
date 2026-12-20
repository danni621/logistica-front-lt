import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { AvisoDemoComponent } from './core/layout/aviso-demo.component';
import { NotificacionesComponent } from './core/notificaciones/notificaciones.component';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, NotificacionesComponent, AvisoDemoComponent],
  template: `<app-aviso-demo /><router-outlet /><app-notificaciones />`,
})
export class App {}
