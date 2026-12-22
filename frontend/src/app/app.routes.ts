import { Routes } from '@angular/router';
import { rolGuard } from './core/guards/rol.guard';

export const routes: Routes = [
  {
    path: 'login',
    loadComponent: () =>
      import('./features/auth/login.component').then((componente) => componente.IniciarSesionComponent)
  },
  {
    path: 'registro',
    loadComponent: () =>
      import('./features/auth/registro.component').then((componente) => componente.RegistroComponent)
  },
  {
    path: 'recuperar-contrasena',
    loadComponent: () =>
      import('./features/auth/recuperar-contrasena.component').then(
        (componente) => componente.RecuperarContrasenaComponent
      )
  },
  {
    path: 'admin',
    canActivate: [rolGuard],
    data: { roles: ['ADMINISTRADOR'] },
    children: [
      {
        path: 'panel',
        loadComponent: () =>
          import('./features/admin/panel-admin.component').then(
            (componente) => componente.PanelAdminComponent
          )
      }
    ]
  },
  {
    path: '',
    pathMatch: 'full',
    redirectTo: 'login'
  }
];
