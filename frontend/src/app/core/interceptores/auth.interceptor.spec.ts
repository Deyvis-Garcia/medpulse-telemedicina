import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { authInterceptor } from './auth.interceptor';
import { ServicioAutenticacion } from '../servicios/auth.service';

describe('authInterceptor', () => {
  const urlApi = 'http://localhost:8080/api/v1';
  let controladorHttp: HttpTestingController;
  let router: Router;
  let servicioAutenticacion: ServicioAutenticacion;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting()
      ]
    });

    controladorHttp = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);
    servicioAutenticacion = TestBed.inject(ServicioAutenticacion);
    spyOn(router, 'navigateByUrl').and.returnValue(Promise.resolve(true));
  });

  afterEach(() => {
    controladorHttp.verify();
  });

  it('envía cookies en las peticiones API y no agrega Authorization', () => {
    let falloLogin: unknown;

    TestBed.inject(HttpClient).get(`${urlApi}/medicos`).subscribe();
    const solicitudApi = controladorHttp.expectOne(`${urlApi}/medicos`);
    expect(solicitudApi.request.withCredentials).toBeTrue();
    expect(solicitudApi.request.headers.has('Authorization')).toBeFalse();
    solicitudApi.flush({});

    TestBed.inject(HttpClient)
      .get(`${urlApi}/medicos/medico-1/disponibilidad?fecha=2026-12-24`)
      .subscribe();
    const solicitudDisponibilidad = controladorHttp.expectOne(
      `${urlApi}/medicos/medico-1/disponibilidad?fecha=2026-12-24`
    );
    expect(solicitudDisponibilidad.request.withCredentials).toBeTrue();
    solicitudDisponibilidad.flush([]);

    TestBed.inject(HttpClient).post(`${urlApi}/autenticacion/login`, {})
      .subscribe({ error: (error: unknown) => (falloLogin = error) });
    const solicitudLogin = controladorHttp.expectOne(`${urlApi}/autenticacion/login`);
    expect(solicitudLogin.request.withCredentials).toBeTrue();
    expect(solicitudLogin.request.headers.has('Authorization')).toBeFalse();
    solicitudLogin.flush({}, { status: 401, statusText: 'Unauthorized' });

    expect(falloLogin).toBeTruthy();
  });

  it('adjunta cookies en rutas API relativas', () => {
    const http = TestBed.inject(HttpClient);

    http.get('/api/v1/medicos/medico-1/disponibilidad?fecha=2026-12-24').subscribe();
    const solicitudApiRelativa = controladorHttp.expectOne(
      '/api/v1/medicos/medico-1/disponibilidad?fecha=2026-12-24'
    );
    expect(solicitudApiRelativa.request.withCredentials).toBeTrue();
    solicitudApiRelativa.flush([]);
  });

  it('refresca mediante cookies y reintenta la petición original', () => {
    const http = TestBed.inject(HttpClient);
    let respuesta: unknown;

    http.get(`${urlApi}/medicos`).subscribe((valor) => (respuesta = valor));
    const solicitudOriginal = controladorHttp.expectOne(`${urlApi}/medicos`);
    expect(solicitudOriginal.request.withCredentials).toBeTrue();
    solicitudOriginal.flush({}, {
      status: 401,
      statusText: 'Unauthorized'
    });

    const solicitudRefresco = controladorHttp.expectOne(`${urlApi}/autenticacion/refrescar`);
    expect(solicitudRefresco.request.body).toBeNull();
    expect(solicitudRefresco.request.withCredentials).toBeTrue();
    solicitudRefresco.flush({
      usuarioId: 'usuario-1',
      correo: 'persona@medpulse.com',
      rol: 'PACIENTE'
    });

    const solicitudReintentada = controladorHttp.expectOne(`${urlApi}/medicos`);
    expect(solicitudReintentada.request.withCredentials).toBeTrue();
    expect(solicitudReintentada.request.headers.has('Authorization')).toBeFalse();
    solicitudReintentada.flush({ correcto: true });

    expect(respuesta).toEqual({ correcto: true });
    expect(servicioAutenticacion.obtenerPerfilActual()).toEqual({
      id: 'usuario-1',
      correo: 'persona@medpulse.com',
      rol: 'PACIENTE'
    });
    expect(router.navigateByUrl).not.toHaveBeenCalled();
  });

  it('no intenta refrescar cuando /me responde 401', () => {
    let falloSesion: unknown;

    TestBed.inject(HttpClient).get(`${urlApi}/autenticacion/me`).subscribe({
      error: (error: unknown) => (falloSesion = error)
    });
    controladorHttp.expectOne(`${urlApi}/autenticacion/me`).flush(
      {},
      { status: 401, statusText: 'Unauthorized' }
    );

    controladorHttp.expectNone(`${urlApi}/autenticacion/refrescar`);
    expect(falloSesion).toBeTruthy();
    expect(router.navigateByUrl).not.toHaveBeenCalled();
  });

  it('limpia el perfil y navega a login cuando falla el refresco', () => {
    servicioAutenticacion.login('persona@medpulse.com', 'clave').subscribe();
    controladorHttp.expectOne(`${urlApi}/autenticacion/login`).flush({
      usuarioId: 'usuario-1',
      correo: 'persona@medpulse.com',
      rol: 'PACIENTE'
    });
    controladorHttp.expectOne(`${urlApi}/autenticacion/me`).flush({
      id: 'usuario-1',
      correo: 'persona@medpulse.com',
      nombreCompleto: 'Persona MedPulse',
      rol: 'PACIENTE',
      activo: true
    });
    const http = TestBed.inject(HttpClient);
    let falloPeticion: unknown;

    http.get(`${urlApi}/medicos`).subscribe({ error: (error: unknown) => (falloPeticion = error) });
    controladorHttp.expectOne(`${urlApi}/medicos`).flush({}, {
      status: 401,
      statusText: 'Unauthorized'
    });
    controladorHttp.expectOne(`${urlApi}/autenticacion/refrescar`).flush(
      {},
      { status: 401, statusText: 'Unauthorized' }
    );

    expect(falloPeticion).toBeTruthy();
    expect(servicioAutenticacion.obtenerPerfilActual()).toBeNull();
    expect(router.navigateByUrl).toHaveBeenCalledWith('/login');
  });
});
