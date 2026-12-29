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
    return this.http.get<EspecialidadCita[]>(`${this.urlBaseMedicos}/especialidades`, {
      withCredentials: true
    });
  }

  listarMedicos(especialidadId?: number): Observable<MedicoCita[]> {
    const params =
      especialidadId === undefined
        ? new HttpParams()
        : new HttpParams().set('especialidadId', especialidadId);

    return this.http.get<MedicoCita[]>(this.urlBaseMedicos, {
      params,
      withCredentials: true
    });
  }

  obtenerDisponibilidad(medicoId: string, fecha: string): Observable<BloqueHorario[]> {
    return this.http.get<BloqueHorario[]>(
      `${this.urlBaseMedicos}/${encodeURIComponent(medicoId)}/disponibilidad`,
      { params: new HttpParams().set('fecha', fecha), withCredentials: true }
    );
  }

  reservarCita(datos: SolicitudReservaCita): Observable<RespuestaCita> {
    return this.http.post<RespuestaCita>(this.urlBaseCitas, datos, { withCredentials: true });
  }

  listarMisCitas(): Observable<CitaPaciente[]> {
    return this.http.get<CitaPaciente[]>(`${this.urlBaseConsultas}/mis-citas`, {
      withCredentials: true
    });
  }

  listarAgendaMedico(desdeFecha?: string): Observable<CitaDetallada[]> {
    const params =
      desdeFecha && this.esFechaIsoValida(desdeFecha)
        ? new HttpParams().set('desdeFecha', desdeFecha)
        : new HttpParams();
    return this.http.get<CitaDetallada[]>(`${this.urlBaseConsultas}/agenda-medico`, {
      params,
      withCredentials: true
    });
  }

  iniciarTeleconsulta(citaId: string): Observable<RespuestaInicioTeleconsulta> {
    return this.http.patch<RespuestaInicioTeleconsulta>(
      `${this.urlBaseConsultas}/${encodeURIComponent(citaId)}/iniciar-teleconsulta`,
      {},
      { withCredentials: true }
    );
  }

  obtenerNotaMedica(citaId: string): Observable<RespuestaNotaMedica> {
    return this.http.get<RespuestaNotaMedica>(
      `${this.urlBaseConsultas}/${encodeURIComponent(citaId)}/nota`,
      { withCredentials: true }
    );
  }

  cancelarCita(citaId: string): Observable<RespuestaMensaje> {
    return this.http.patch<RespuestaMensaje>(
      `${this.urlBaseConsultas}/${encodeURIComponent(citaId)}/cancelar`,
      {},
      { withCredentials: true }
    );
  }

  completarConsulta(
    citaId: string,
    datos: SolicitudNotaMedica
  ): Observable<RespuestaNotaMedica> {
    return this.http.post<RespuestaNotaMedica>(
      `${this.urlBaseConsultas}/${encodeURIComponent(citaId)}/completar`,
      datos,
      { withCredentials: true }
    );
  }

  private esFechaIsoValida(fecha: string): boolean {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) {
      return false;
    }

    const [anio, mes, dia] = fecha.split('-').map(Number);
    if (mes < 1 || mes > 12) {
      return false;
    }

    const bisiesto = anio % 4 === 0 && (anio % 100 !== 0 || anio % 400 === 0);
    const diasPorMes = [31, bisiesto ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
    return dia >= 1 && dia <= diasPorMes[mes - 1];
  }
}
