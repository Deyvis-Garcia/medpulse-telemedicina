export interface PacienteAdmin {
  id: string;
  nombreCompleto: string;
  correo: string;
  activo: boolean;
}

export interface MedicoAdmin {
  medicoId: string;
  usuarioId: string;
  nombreCompleto: string;
  correo: string;
  especialidadId: number;
  especialidadNombre: string;
  numeroColegiatura: string;
  activo: boolean;
}

export interface EspecialidadAdmin {
  id: number;
  nombre: string;
  tarifaBase: number;
}

export interface DatosActualizarPaciente {
  nombreCompleto: string;
  correo: string;
  activo: boolean;
}

export interface DatosActualizarMedico {
  nombreCompleto: string;
  correo: string;
  activo: boolean;
}

export interface DatosCrearMedico {
  nombreCompleto: string;
  correo: string;
  contrasenaTemporal: string;
  especialidadId: number;
  numeroColegiatura: string;
}

export interface DatosCrearEspecialidad {
  nombre: string;
  tarifaBase: number;
}

export type DatosActualizarEspecialidad = DatosCrearEspecialidad;

export interface DatosRegistrarHorario {
  diaSemana: number;
  horaInicio: string;
  horaFin: string;
}

export type DatosActualizarHorario = DatosRegistrarHorario;

export interface HorarioMedicoAdmin extends DatosRegistrarHorario {
  id: string;
  medicoId: string;
}

export interface RespuestaCrearMedico {
  mensaje: string;
  medicoId: string;
  correo: string;
  colegiatura: string;
}
