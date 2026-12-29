import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import {
  BloqueHorario,
  CitaDetallada,
  CitaPaciente,
  EspecialidadCita,
  MedicoCita,
  RespuestaNotaMedica,
  RespuestaInicioTeleconsulta,
  RespuestaCita,
  RespuestaMensaje,
  SolicitudNotaMedica,
  SolicitudReservaCita
} from '../modelos/citas.model';

@Injectable({
  providedIn: 'root'
})
export class ServicioCitas {
  private readonly http = inject(HttpClient);
  private readonly urlBaseMedicos = 'http://localhost:8080/api/v1/medicos';
  private readonly urlBaseCitas = 'http://localhost:8080/api/v1/citas';
  private readonly urlBaseConsultas = 'http://localhost:8080/api/v1/consultas';

  listarEspecialidades(): Observable<EspecialidadCita[]> {
    return this.http.get<EspecialidadCita[]>(`${this.urlBaseMedicos}/especialidades`);
  }

  listarMedicos(especialidadId?: number): Observable<MedicoCita[]> {
    const params =
      especialidadId === undefined
        ? new HttpParams()
        : new HttpParams().set('especialidadId', especialidadId);

    return this.http.get<MedicoCita[]>(this.urlBaseMedicos, { params });
  }

  obtenerDisponibilidad(medicoId: string, fecha: string): Observable<BloqueHorario[]> {
    return this.http.get<BloqueHorario[]>(
      `${this.urlBaseMedicos}/${encodeURIComponent(medicoId)}/disponibilidad`,
      { params: new HttpParams().set('fecha', fecha) }
    );
  }

  reservarCita(datos: SolicitudReservaCita): Observable<RespuestaCita> {
    return this.http.post<RespuestaCita>(this.urlBaseCitas, datos);
  }

  listarMisCitas(): Observable<CitaPaciente[]> {
    return this.http.get<CitaPaciente[]>(`${this.urlBaseConsultas}/mis-citas`);
  }

  listarAgendaMedico(desdeFecha?: string): Observable<CitaDetallada[]> {
    const opciones = desdeFecha
      ? { params: new HttpParams().set('desdeFecha', desdeFecha) }
      : {};
    return this.http.get<CitaDetallada[]>(`${this.urlBaseConsultas}/agenda-medico`, opciones);
  }

  iniciarTeleconsulta(citaId: string): Observable<RespuestaInicioTeleconsulta> {
    return this.http.patch<RespuestaInicioTeleconsulta>(
      `${this.urlBaseConsultas}/${encodeURIComponent(citaId)}/iniciar-teleconsulta`,
      {}
    );
  }

  obtenerNotaMedica(citaId: string): Observable<RespuestaNotaMedica> {
    return this.http.get<RespuestaNotaMedica>(
      `${this.urlBaseConsultas}/${encodeURIComponent(citaId)}/nota`
    );
  }

  cancelarCita(citaId: string): Observable<RespuestaMensaje> {
    return this.http.patch<RespuestaMensaje>(
      `${this.urlBaseConsultas}/${encodeURIComponent(citaId)}/cancelar`,
      {}
    );
  }

  completarConsulta(
    citaId: string,
    datos: SolicitudNotaMedica
  ): Observable<RespuestaNotaMedica> {
    return this.http.post<RespuestaNotaMedica>(
      `${this.urlBaseConsultas}/${encodeURIComponent(citaId)}/completar`,
      datos
    );
  }
}
