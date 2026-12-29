import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ServicioCitas } from './citas.service';

describe('ServicioCitas', () => {
  const urlMedicos = 'http://localhost:8080/api/v1/medicos';
  const urlCitas = 'http://localhost:8080/api/v1/citas';
  const urlConsultas = 'http://localhost:8080/api/v1/consultas';
  let servicio: ServicioCitas;
  let controladorHttp: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()]
    });
    servicio = TestBed.inject(ServicioCitas);
    controladorHttp = TestBed.inject(HttpTestingController);
  });

  afterEach(() => controladorHttp.verify());

  it('filtra médicos y solicita bloques de disponibilidad para la fecha elegida', () => {
    servicio.listarEspecialidades().subscribe();
    const solicitudEspecialidades = controladorHttp.expectOne(`${urlMedicos}/especialidades`);
    expect(solicitudEspecialidades.request.withCredentials).toBeTrue();
    solicitudEspecialidades.flush([]);

    servicio.listarMedicos(3).subscribe();
    const solicitudMedicos = controladorHttp.expectOne(
      (peticion) =>
        peticion.url === urlMedicos && peticion.params.get('especialidadId') === '3'
    );
    expect(solicitudMedicos.request.method).toBe('GET');
    expect(solicitudMedicos.request.withCredentials).toBeTrue();
    solicitudMedicos.flush([]);

    servicio.obtenerDisponibilidad('medico-1', '2026-12-24').subscribe();
    const solicitudDisponibilidad = controladorHttp.expectOne(
      (peticion) =>
        peticion.url === `${urlMedicos}/medico-1/disponibilidad` &&
        peticion.params.get('fecha') === '2026-12-24'
    );
    expect(solicitudDisponibilidad.request.withCredentials).toBeTrue();
    solicitudDisponibilidad.flush([]);
  });

  it('envía la reserva y devuelve el precio calculado por el backend', () => {
    const solicitud = {
      medicoId: 'medico-1',
      fechaCita: '2026-12-24',
      horaInicio: '09:30',
      duracionMinutos: 30,
      esTelemedicina: true,
      tipoCobertura: 'SEGURO_PRIVADO' as const
    };
    const respuesta = {
      id: 'cita-1',
      pacienteId: 'paciente-1',
      ...solicitud,
      horaFin: '10:00',
      precioFinal: 30,
      estado: 'CONFIRMADA',
      enlaceReunion: 'https://ejemplo.test/reunion'
    };

    servicio.reservarCita(solicitud).subscribe((resultado) => {
      expect(resultado.precioFinal).toBe(30);
    });

    const peticion = controladorHttp.expectOne(urlCitas);
    expect(peticion.request.method).toBe('POST');
    expect(peticion.request.withCredentials).toBeTrue();
    expect(peticion.request.body).toEqual(solicitud);
    peticion.flush(respuesta);
  });

  it('consulta y cancela citas en la ruta de consultas publicada por el backend', () => {
    servicio.listarMisCitas().subscribe();
    const solicitudListado = controladorHttp.expectOne(`${urlConsultas}/mis-citas`);
    expect(solicitudListado.request.method).toBe('GET');
    expect(solicitudListado.request.withCredentials).toBeTrue();
    solicitudListado.flush([]);

    servicio.cancelarCita('cita-1').subscribe();
    const solicitudCancelacion = controladorHttp.expectOne(
      `${urlConsultas}/cita-1/cancelar`
    );
    expect(solicitudCancelacion.request.method).toBe('PATCH');
    expect(solicitudCancelacion.request.withCredentials).toBeTrue();
    solicitudCancelacion.flush({ mensaje: 'Cita cancelada correctamente.' });
  });

  it('carga la agenda médica y la nota médica de una cita', () => {
    servicio.listarAgendaMedico().subscribe();
    const solicitudAgenda = controladorHttp.expectOne(`${urlConsultas}/agenda-medico`);
    expect(solicitudAgenda.request.method).toBe('GET');
    expect(solicitudAgenda.request.withCredentials).toBeTrue();
    solicitudAgenda.flush([]);

    servicio.obtenerNotaMedica('cita-2').subscribe();
    const solicitudNota = controladorHttp.expectOne(`${urlConsultas}/cita-2/nota`);
    expect(solicitudNota.request.method).toBe('GET');
    expect(solicitudNota.request.withCredentials).toBeTrue();
    solicitudNota.flush({
      id: 'nota-1',
      citaId: 'cita-2',
      diagnostico: 'Migraña',
      receta: 'Reposo',
      creadoEn: '2026-12-23T12:00:00'
    });
  });

  it('envía diagnóstico y receta al completar una consulta', () => {
    const datos = {
      diagnostico: 'Migraña',
      receta: 'Reposo e hidratación'
    };

    servicio.completarConsulta('cita-2', datos).subscribe();

    const solicitud = controladorHttp.expectOne(`${urlConsultas}/cita-2/completar`);
    expect(solicitud.request.method).toBe('POST');
    expect(solicitud.request.withCredentials).toBeTrue();
    expect(solicitud.request.body).toEqual(datos);
    solicitud.flush({
      id: 'nota-1',
      citaId: 'cita-2',
      ...datos,
      creadoEn: '2026-12-23T12:00:00'
    });
  });

  it('filtra la agenda por fecha y registra el inicio de una teleconsulta', () => {
    servicio.listarAgendaMedico('2026-12-25').subscribe();
    const solicitudAgenda = controladorHttp.expectOne(
      (peticion) =>
        peticion.url === `${urlConsultas}/agenda-medico` &&
        peticion.params.get('desdeFecha') === '2026-12-25'
    );
    expect(solicitudAgenda.request.method).toBe('GET');
    expect(solicitudAgenda.request.withCredentials).toBeTrue();
    solicitudAgenda.flush([]);

    servicio.iniciarTeleconsulta('cita-3').subscribe();
    const solicitudInicio = controladorHttp.expectOne(
      `${urlConsultas}/cita-3/iniciar-teleconsulta`
    );
    expect(solicitudInicio.request.method).toBe('PATCH');
    expect(solicitudInicio.request.withCredentials).toBeTrue();
    solicitudInicio.flush({
      enlaceReunion: 'https://ejemplo.test/reunion',
      mensaje: 'Teleconsulta iniciada correctamente.'
    });
  });

  it('omite desdeFecha vacío o inválido al consultar la agenda', () => {
    for (const fecha of ['', '2026-2-3', '2026-02-30']) {
      servicio.listarAgendaMedico(fecha).subscribe();
      const solicitud = controladorHttp.expectOne(`${urlConsultas}/agenda-medico`);
      expect(solicitud.request.params.has('desdeFecha')).toBeFalse();
      solicitud.flush([]);
    }

    servicio.listarAgendaMedico(undefined).subscribe();
    const solicitudSinFecha = controladorHttp.expectOne(`${urlConsultas}/agenda-medico`);
    expect(solicitudSinFecha.request.params.has('desdeFecha')).toBeFalse();
    solicitudSinFecha.flush([]);
  });
});
