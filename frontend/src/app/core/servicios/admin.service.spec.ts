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

  it('crea médicos con POST y obtiene especialidades del endpoint público de médicos', () => {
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
      'http://localhost:8080/api/v1/medicos/especialidades'
    );
    expect(solicitudEspecialidades.request.method).toBe('GET');
    solicitudEspecialidades.flush([]);
  });

  it('crea especialidades y registra horarios semanales para médicos', () => {
    const especialidad = { nombre: 'Neurología', tarifaBase: 120 };
    servicio.crearEspecialidad(especialidad).subscribe();
    const solicitudEspecialidad = controladorHttp.expectOne(`${urlAdmin}/especialidades`);
    expect(solicitudEspecialidad.request.method).toBe('POST');
    expect(solicitudEspecialidad.request.body).toEqual(especialidad);
    solicitudEspecialidad.flush({ id: 3, ...especialidad });

    const horario = { diaSemana: 1, horaInicio: '09:00', horaFin: '17:00' };
    servicio.registrarHorario('medico-1', horario).subscribe();
    const solicitudHorario = controladorHttp.expectOne(
      `${urlAdmin}/medicos/medico-1/horarios`
    );
    expect(solicitudHorario.request.method).toBe('POST');
    expect(solicitudHorario.request.body).toEqual(horario);
    solicitudHorario.flush({ id: 'horario-1', medicoId: 'medico-1', ...horario });
  });
});
