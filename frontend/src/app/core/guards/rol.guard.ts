import { CanActivateFn, Router } from '@angular/router';
import { inject } from '@angular/core';
import { RolUsuario } from '../modelos/auth.model';
import { ServicioAutenticacion } from '../servicios/auth.service';

const RUTAS_PRINCIPALES: Record<RolUsuario, string> = {
  ADMINISTRADOR: '/admin/panel',
  MEDICO: '/medico/agenda',
  PACIENTE: '/paciente/mis-citas'
};

export const rolGuard: CanActivateFn = (ruta) => {
  const servicioAutenticacion = inject(ServicioAutenticacion);
  const router = inject(Router);
  const rolActual = servicioAutenticacion.obtenerRolActual();

  if (!rolActual) {
    return router.parseUrl('/login');
  }

  const rolesPermitidos: unknown = ruta.data['roles'];
  if (!Array.isArray(rolesPermitidos) || !rolesPermitidos.includes(rolActual)) {
    return router.parseUrl(RUTAS_PRINCIPALES[rolActual]);
  }

  return true;
};
