import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { NotificacionesComponent } from './core/notificaciones/notificaciones.component';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, NotificacionesComponent],
  template: `<router-outlet /><app-notificaciones />`,
})
export class App {}
