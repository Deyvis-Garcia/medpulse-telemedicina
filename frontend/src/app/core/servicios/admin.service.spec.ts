import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ServicioAdmin } from './admin.service';

describe('ServicioAdmin', () => {
  const urlAdmin = 'http://localhost:8080/api/v1/admin';
  let servicio: ServicioAdmin;
  let controladorHttp: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()]
    });
    servicio = TestBed.inject(ServicioAdmin);
    controladorHttp = TestBed.inject(HttpTestingController);
  });

  afterEach(() => controladorHttp.verify());

  it('lista pacientes por nombre con el parámetro normalizado', () => {
    servicio.listarPacientes('  Ana Pérez  ').subscribe();

    const solicitud = controladorHttp.expectOne(
      (peticion) =>
        peticion.url === `${urlAdmin}/pacientes` &&
        peticion.params.get('nombre') === 'Ana Pérez'
    );
    expect(solicitud.request.method).toBe('GET');
    solicitud.flush([]);
  });

  it('lista médicos por el endpoint de administración', () => {
    servicio.listarMedicos('Luis').subscribe();

    const solicitud = controladorHttp.expectOne(
      (peticion) =>
        peticion.url === `${urlAdmin}/medicos` && peticion.params.get('nombre') === 'Luis'
    );
    expect(solicitud.request.method).toBe('GET');
    solicitud.flush([]);
  });

  it('actualiza pacientes y médicos con PUT y sus identificadores respectivos', () => {
    const datos = {
      nombreCompleto: 'Ana Pérez',
      correo: 'ana@medpulse.com',
      activo: false
    };

    servicio.actualizarPaciente('usuario-1', datos).subscribe();
    const solicitudPaciente = controladorHttp.expectOne(`${urlAdmin}/pacientes/usuario-1`);
    expect(solicitudPaciente.request.method).toBe('PUT');
    expect(solicitudPaciente.request.body).toEqual(datos);
    solicitudPaciente.flush({ id: 'usuario-1', ...datos });

    servicio.actualizarMedico('medico-1', datos).subscribe();
    const solicitudMedico = controladorHttp.expectOne(`${urlAdmin}/medicos/medico-1`);
    expect(solicitudMedico.request.method).toBe('PUT');
    expect(solicitudMedico.request.body).toEqual(datos);
    solicitudMedico.flush({ medicoId: 'medico-1', ...datos });
  });

  it('crea médicos con POST y lista especialidades del endpoint de administración', () => {
    const datos = {
      nombreCompleto: 'Luis Pérez',
      correo: 'luis@medpulse.com',
      contrasenaTemporal: 'clave-temporal',
      especialidadId: 2,
      numeroColegiatura: 'CMP-123'
    };

    servicio.crearMedico(datos).subscribe();
    const solicitudCreacion = controladorHttp.expectOne(`${urlAdmin}/medicos`);
    expect(solicitudCreacion.request.method).toBe('POST');
    expect(solicitudCreacion.request.body).toEqual(datos);
    solicitudCreacion.flush({
      mensaje: 'Médico registrado exitosamente.',
      medicoId: 'medico-1',
      correo: datos.correo,
      colegiatura: datos.numeroColegiatura
    });

    servicio.listarEspecialidades().subscribe();
    const solicitudEspecialidades = controladorHttp.expectOne(
      `${urlAdmin}/especialidades`
    );
    expect(solicitudEspecialidades.request.method).toBe('GET');
    solicitudEspecialidades.flush([]);
  });

  it('completa el CRUD de especialidades y horarios semanales', () => {
    const especialidad = { nombre: 'Neurología', tarifaBase: 120 };
    servicio.crearEspecialidad(especialidad).subscribe();
    const solicitudEspecialidad = controladorHttp.expectOne(`${urlAdmin}/especialidades`);
    expect(solicitudEspecialidad.request.method).toBe('POST');
    expect(solicitudEspecialidad.request.body).toEqual(especialidad);
    solicitudEspecialidad.flush({ id: 3, ...especialidad });

    servicio.actualizarEspecialidad(3, especialidad).subscribe();
    const solicitudActualizarEspecialidad = controladorHttp.expectOne(
      `${urlAdmin}/especialidades/3`
    );
    expect(solicitudActualizarEspecialidad.request.method).toBe('PUT');
    expect(solicitudActualizarEspecialidad.request.body).toEqual(especialidad);
    solicitudActualizarEspecialidad.flush({ id: 3, ...especialidad });

    servicio.eliminarEspecialidad(3).subscribe();
    const solicitudEliminarEspecialidad = controladorHttp.expectOne(
      `${urlAdmin}/especialidades/3`
    );
    expect(solicitudEliminarEspecialidad.request.method).toBe('DELETE');
    solicitudEliminarEspecialidad.flush(null);

    const horario = { diaSemana: 1, horaInicio: '09:00', horaFin: '17:00' };
    servicio.crearHorarioMedico('medico-1', horario).subscribe();
    const solicitudCrearHorario = controladorHttp.expectOne(
      `${urlAdmin}/medicos/medico-1/horarios`
    );
    expect(solicitudCrearHorario.request.method).toBe('POST');
    expect(solicitudCrearHorario.request.body).toEqual(horario);
    solicitudCrearHorario.flush({ id: 'horario-1', medicoId: 'medico-1', ...horario });

    servicio.listarHorariosMedico('medico-1').subscribe();
    const solicitudListarHorarios = controladorHttp.expectOne(
      `${urlAdmin}/medicos/medico-1/horarios`
    );
    expect(solicitudListarHorarios.request.method).toBe('GET');
    solicitudListarHorarios.flush([]);

    servicio.actualizarHorario('horario-1', horario).subscribe();
    const solicitudActualizarHorario = controladorHttp.expectOne(
      `${urlAdmin}/horarios/horario-1`
    );
    expect(solicitudActualizarHorario.request.method).toBe('PUT');
    expect(solicitudActualizarHorario.request.body).toEqual(horario);
    solicitudActualizarHorario.flush({ id: 'horario-1', medicoId: 'medico-1', ...horario });

    servicio.eliminarHorario('horario-1').subscribe();
    const solicitudEliminarHorario = controladorHttp.expectOne(
      `${urlAdmin}/horarios/horario-1`
    );
    expect(solicitudEliminarHorario.request.method).toBe('DELETE');
    solicitudEliminarHorario.flush(null);
  });
});
