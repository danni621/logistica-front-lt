import { Routes } from '@angular/router';
import { autenticadoGuard, invitadoGuard, rolGuard } from './core/auth/auth.guards';
import { ShellComponent } from './core/layout/shell.component';

// Cada dominio se carga de forma diferida (lazy) y las rutas internas quedan protegidas por guards funcionales.
export const routes: Routes = [
  {
    path: 'login',
    canActivate: [invitadoGuard],
    title: 'Iniciar sesión · Logística',
    loadComponent: () => import('./domains/auth/feature/login.page').then((m) => m.LoginPage),
  },
  {
    path: '',
    component: ShellComponent,
    canActivate: [autenticadoGuard],
    canActivateChild: [autenticadoGuard],
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'envios/nuevo' },
      {
        path: 'envios/nuevo',
        title: 'Nuevo envío · Logística',
        loadComponent: () => import('./domains/envios/feature/registro-envio.page').then((m) => m.RegistroEnvioPage),
      },
      {
        path: 'envios/:numeroRemesa',
        title: 'Remesa · Logística',
        loadComponent: () => import('./domains/envios/feature/detalle-envio.page').then((m) => m.DetalleEnvioPage),
      },
      {
        path: 'reportes/ventas',
        title: 'Reporte de ventas · Logística',
        canActivate: [rolGuard('Coordinador')],
        loadComponent: () => import('./domains/reportes/feature/reporte-ventas.page').then((m) => m.ReporteVentasPage),
      },
    ],
  },
  { path: '**', redirectTo: '' },
];
