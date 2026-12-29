export interface EspecialidadCita {
  id: number;
  nombre: string;
  tarifaBase: number;
}

export interface MedicoCita {
  id: string;
  nombreCompleto: string;
  especialidad: string;
  tarifaBase: number;
  colegiatura: string;
}

export interface BloqueHorario {
  horaInicio: string;
  horaFin: string;
  disponible: boolean;
}

export type TipoCobertura = 'PARTICULAR' | 'SEGURO_PRIVADO' | 'EMERGENCIA';

export interface SolicitudReservaCita {
  medicoId: string;
  fechaCita: string;
  horaInicio: string;
  duracionMinutos: number;
  esTelemedicina: boolean;
  tipoCobertura: TipoCobertura;
}

export interface RespuestaCita {
  id: string;
  pacienteId: string;
  medicoId: string;
  fechaCita: string;
  horaInicio: string;
  horaFin: string;
  esTelemedicina: boolean;
  tipoCobertura: TipoCobertura;
  precioFinal: number;
  estado: string;
  enlaceReunion: string | null;
}

export interface CitaPaciente extends RespuestaCita {
  nombrePaciente: string;
  nombreMedico: string;
  salaIniciada: boolean;
  diagnostico: string | null;
  receta: string | null;
  medico?: {
    usuario?: {
      nombreCompleto?: string;
    };
  };
}

export type CitaDetallada = CitaPaciente;

export interface RespuestaInicioTeleconsulta {
  enlaceReunion: string;
  mensaje: string;
}

export interface RespuestaMensaje {
  mensaje: string;
}

export interface SolicitudNotaMedica {
  diagnostico: string;
  receta: string;
}

export interface RespuestaNotaMedica extends SolicitudNotaMedica {
  id: string;
  citaId: string;
  creadoEn: string;
}
