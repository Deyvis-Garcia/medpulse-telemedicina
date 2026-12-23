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
}
