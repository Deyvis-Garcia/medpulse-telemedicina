export interface RespuestaAutenticacion {
  usuarioId: string;
  correo: string;
  rol: RolUsuario;
}

export type RolUsuario = 'ADMINISTRADOR' | 'MEDICO' | 'PACIENTE';

export interface UsuarioSesion {
  id: string;
  correo: string;
  rol: RolUsuario;
  nombreCompleto?: string;
}

export interface ResumenSesionActual {
  id: string;
  correo: string;
  rol: RolUsuario;
  nombreCompleto: string;
  activo: boolean;
}
