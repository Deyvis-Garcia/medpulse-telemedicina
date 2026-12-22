export interface RespuestaTokens {
  tokenAcceso: string;
  tokenRefresco: string;
  tipoToken: string;
  expiraEnSegundos: number;
}

export type RolUsuario = 'ADMINISTRADOR' | 'MEDICO' | 'PACIENTE';

export interface UsuarioSesion {
  id: string;
  correo: string;
  rol: RolUsuario;
}
