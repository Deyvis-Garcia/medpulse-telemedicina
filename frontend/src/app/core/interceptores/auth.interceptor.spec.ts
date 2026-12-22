import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { authInterceptor } from './auth.interceptor';

describe('authInterceptor', () => {
  const urlApi = 'http://localhost:8080/api/v1';
  let controladorHttp: HttpTestingController;
  let router: Router;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting()
      ]
    });

    controladorHttp = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);
    spyOn(router, 'navigateByUrl').and.returnValue(Promise.resolve(true));
  });

  afterEach(() => {
    controladorHttp.verify();
    localStorage.clear();
  });

  it('adjunta el token a la API, pero lo omite en login', () => {
    localStorage.setItem('tokenAcceso', 'token-actual');
    let falloLogin: unknown;

    TestBed.inject(HttpClient).get(`${urlApi}/medicos`).subscribe();
    const solicitudApi = controladorHttp.expectOne(`${urlApi}/medicos`);
    expect(solicitudApi.request.headers.get('Authorization')).toBe('Bearer token-actual');
    solicitudApi.flush({});

    TestBed.inject(HttpClient).post(`${urlApi}/autenticacion/login`, {})
      .subscribe({ error: (error: unknown) => (falloLogin = error) });
    const solicitudLogin = controladorHttp.expectOne(`${urlApi}/autenticacion/login`);
    expect(solicitudLogin.request.headers.has('Authorization')).toBeFalse();
    solicitudLogin.flush({}, { status: 401, statusText: 'Unauthorized' });

    expect(falloLogin).toBeTruthy();
  });

  it('refresca los tokens y reintenta la petición original con el token nuevo', () => {
    localStorage.setItem('tokenAcceso', 'token-vencido');
    localStorage.setItem('tokenRefresco', 'refresco-actual');
    const http = TestBed.inject(HttpClient);
    let respuesta: unknown;

    http.get(`${urlApi}/medicos`).subscribe((valor) => (respuesta = valor));
    controladorHttp.expectOne(`${urlApi}/medicos`).flush({}, {
      status: 401,
      statusText: 'Unauthorized'
    });

    const solicitudRefresco = controladorHttp.expectOne(`${urlApi}/autenticacion/refrescar`);
    expect(solicitudRefresco.request.body).toEqual({ tokenRefresco: 'refresco-actual' });
    solicitudRefresco.flush({
      tokenAcceso: 'token-nuevo',
      tokenRefresco: 'refresco-nuevo',
      tipoToken: 'Bearer',
      expiraEnSegundos: 900
    });

    const solicitudReintentada = controladorHttp.expectOne(`${urlApi}/medicos`);
    expect(solicitudReintentada.request.headers.get('Authorization')).toBe('Bearer token-nuevo');
    solicitudReintentada.flush({ correcto: true });

    expect(respuesta).toEqual({ correcto: true });
    expect(localStorage.getItem('tokenAcceso')).toBe('token-nuevo');
    expect(localStorage.getItem('tokenRefresco')).toBe('refresco-nuevo');
    expect(router.navigateByUrl).not.toHaveBeenCalled();
  });

  it('limpia los tokens y navega a login cuando falla el refresco', () => {
    localStorage.setItem('tokenAcceso', 'token-vencido');
    localStorage.setItem('tokenRefresco', 'refresco-vencido');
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
    expect(localStorage.getItem('tokenAcceso')).toBeNull();
    expect(localStorage.getItem('tokenRefresco')).toBeNull();
    expect(router.navigateByUrl).toHaveBeenCalledWith('/login');
  });
});
