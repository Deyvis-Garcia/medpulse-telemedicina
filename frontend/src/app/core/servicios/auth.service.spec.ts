import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing';
import { fakeAsync, TestBed, tick } from '@angular/core/testing';
import { ServicioAutenticacion } from './auth.service';

describe('ServicioAutenticacion', () => {
  const urlAutenticacion = 'http://localhost:8080/api/v1/autenticacion';
  let servicio: ServicioAutenticacion;
  let controladorHttp: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()]
    });
    servicio = TestBed.inject(ServicioAutenticacion);
    controladorHttp = TestBed.inject(HttpTestingController);
  });

  afterEach(() => controladorHttp.verify());

  it('rehidrata el perfil desde /me y envía credenciales', () => {
    servicio.verificarSesion().subscribe();

    const solicitud = controladorHttp.expectOne(`${urlAutenticacion}/me`);
    expect(solicitud.request.method).toBe('GET');
    expect(solicitud.request.withCredentials).toBeTrue();
    solicitud.flush({
      id: 'usuario-1',
      nombreCompleto: 'Ana Pérez',
      correo: 'ana@medpulse.com',
      rol: 'PACIENTE',
      activo: true
    });

    expect(servicio.obtenerPerfilActual()).toEqual({
      id: 'usuario-1',
      correo: 'ana@medpulse.com',
      rol: 'PACIENTE',
      nombreCompleto: 'Ana Pérez'
    });
  });

  it('limpia el perfil cuando /me responde 401', () => {
    servicio.login('ana@medpulse.com', 'clave').subscribe();
    controladorHttp.expectOne(`${urlAutenticacion}/login`).flush({
      usuarioId: 'usuario-1',
      correo: 'ana@medpulse.com',
      rol: 'PACIENTE'
    });
    controladorHttp.expectOne(`${urlAutenticacion}/me`).flush({
      id: 'usuario-1',
      nombreCompleto: 'Ana Pérez',
      correo: 'ana@medpulse.com',
      rol: 'PACIENTE',
      activo: true
    });

    servicio.verificarSesion().subscribe();
    controladorHttp.expectOne(`${urlAutenticacion}/me`).flush(
      { mensaje: 'No autenticado' },
      { status: 401, statusText: 'Unauthorized' }
    );

    expect(servicio.obtenerPerfilActual()).toBeNull();
  });

  it('completa la verificación de sesión ante errores del backend', () => {
    let completado = false;
    servicio.verificarSesion().subscribe({
      complete: () => (completado = true)
    });

    controladorHttp.expectOne(`${urlAutenticacion}/me`).flush(
      { mensaje: 'Error interno' },
      { status: 500, statusText: 'Internal Server Error' }
    );

    expect(completado).toBeTrue();
    expect(servicio.obtenerPerfilActual()).toBeNull();
  });

  it('completa la verificación si /me tarda más de cinco segundos', fakeAsync(() => {
    let completado = false;
    servicio.verificarSesion().subscribe({
      complete: () => (completado = true)
    });
    controladorHttp.expectOne(`${urlAutenticacion}/me`);

    tick(5000);

    expect(completado).toBeTrue();
    expect(servicio.obtenerPerfilActual()).toBeNull();
  }));

  it('carga el nombre completo después del login', () => {
    let resultado: string | undefined;
    servicio.login('ana@medpulse.com', 'clave').subscribe(() => {
      resultado = servicio.obtenerPerfilActual()?.nombreCompleto;
    });
    controladorHttp.expectOne(`${urlAutenticacion}/login`).flush({
      usuarioId: 'usuario-1',
      correo: 'ana@medpulse.com',
      rol: 'PACIENTE'
    });
    const solicitudSesion = controladorHttp.expectOne(`${urlAutenticacion}/me`);
    expect(solicitudSesion.request.withCredentials).toBeTrue();
    solicitudSesion.flush({
      id: 'usuario-1',
      nombreCompleto: 'Ana Pérez',
      correo: 'ana@medpulse.com',
      rol: 'PACIENTE',
      activo: true
    });

    expect(resultado).toBe('Ana Pérez');
  });
});
