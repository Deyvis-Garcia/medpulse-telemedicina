import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import {
  DatosActualizarEspecialidad,
  DatosActualizarHorario,
  DatosActualizarMedico,
  DatosActualizarPaciente,
  DatosCrearEspecialidad,
  DatosCrearMedico,
  DatosRegistrarHorario,
  EspecialidadAdmin,
  HorarioMedicoAdmin,
  MedicoAdmin,
  PacienteAdmin,
  RespuestaCrearMedico
} from '../modelos/admin.model';

@Injectable({
  providedIn: 'root'
})
export class ServicioAdmin {
  private readonly http = inject(HttpClient);
  private readonly urlBaseAdmin = 'http://localhost:8080/api/v1/admin';

  listarPacientes(nombre?: string): Observable<PacienteAdmin[]> {
    return this.http.get<PacienteAdmin[]>(`${this.urlBaseAdmin}/pacientes`, {
      params: this.crearParametrosNombre(nombre)
    });
  }

  actualizarPaciente(
    usuarioId: string,
    datos: DatosActualizarPaciente
  ): Observable<PacienteAdmin> {
    return this.http.put<PacienteAdmin>(
      `${this.urlBaseAdmin}/pacientes/${encodeURIComponent(usuarioId)}`,
      datos
    );
  }

  listarMedicos(nombre?: string): Observable<MedicoAdmin[]> {
    return this.http.get<MedicoAdmin[]>(`${this.urlBaseAdmin}/medicos`, {
      params: this.crearParametrosNombre(nombre)
    });
  }

  crearMedico(datos: DatosCrearMedico): Observable<RespuestaCrearMedico> {
    return this.http.post<RespuestaCrearMedico>(`${this.urlBaseAdmin}/medicos`, datos);
  }

  crearEspecialidad(datos: DatosCrearEspecialidad): Observable<EspecialidadAdmin> {
    return this.http.post<EspecialidadAdmin>(`${this.urlBaseAdmin}/especialidades`, datos);
  }

  actualizarEspecialidad(
    id: number,
    datos: DatosActualizarEspecialidad
  ): Observable<EspecialidadAdmin> {
    return this.http.put<EspecialidadAdmin>(
      `${this.urlBaseAdmin}/especialidades/${encodeURIComponent(id)}`,
      datos
    );
  }

  eliminarEspecialidad(id: number): Observable<void> {
    return this.http.delete<void>(
      `${this.urlBaseAdmin}/especialidades/${encodeURIComponent(id)}`
    );
  }

  listarHorariosMedico(medicoId: string): Observable<HorarioMedicoAdmin[]> {
    return this.http.get<HorarioMedicoAdmin[]>(
      `${this.urlBaseAdmin}/medicos/${encodeURIComponent(medicoId)}/horarios`
    );
  }

  crearHorarioMedico(
    medicoId: string,
    datos: DatosRegistrarHorario
  ): Observable<HorarioMedicoAdmin> {
    return this.http.post<HorarioMedicoAdmin>(
      `${this.urlBaseAdmin}/medicos/${encodeURIComponent(medicoId)}/horarios`,
      datos
    );
  }

  actualizarHorario(
    horarioId: string,
    datos: DatosActualizarHorario
  ): Observable<HorarioMedicoAdmin> {
    return this.http.put<HorarioMedicoAdmin>(
      `${this.urlBaseAdmin}/horarios/${encodeURIComponent(horarioId)}`,
      datos
    );
  }

  eliminarHorario(horarioId: string): Observable<void> {
    return this.http.delete<void>(
      `${this.urlBaseAdmin}/horarios/${encodeURIComponent(horarioId)}`
    );
  }

  actualizarMedico(
    medicoId: string,
    datos: DatosActualizarMedico
  ): Observable<MedicoAdmin> {
    return this.http.put<MedicoAdmin>(
      `${this.urlBaseAdmin}/medicos/${encodeURIComponent(medicoId)}`,
      datos
    );
  }

  listarEspecialidades(): Observable<EspecialidadAdmin[]> {
    return this.http.get<EspecialidadAdmin[]>(`${this.urlBaseAdmin}/especialidades`);
  }

  private crearParametrosNombre(nombre?: string): HttpParams {
    const nombreNormalizado = nombre?.trim();
    return nombreNormalizado
      ? new HttpParams().set('nombre', nombreNormalizado)
      : new HttpParams();
  }
}
