import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { RolUsuario } from '../../core/modelos/auth.model';
import { ServicioAutenticacion } from '../../core/servicios/auth.service';
import { IniciarSesionComponent } from './login.component';

describe('IniciarSesionComponent', () => {
  let rolActual: RolUsuario;
  let servicioAutenticacion: {
    login: jasmine.Spy;
    obtenerRolActual: jasmine.Spy;
  };
  let router: Router;

  beforeEach(() => {
    rolActual = 'PACIENTE';
    servicioAutenticacion = {
      login: jasmine.createSpy('login').and.returnValue(
        of({
          tokenAcceso: 'acceso',
          tokenRefresco: 'refresco',
          tipoToken: 'Bearer',
          expiraEnSegundos: 900
        })
      ),
      obtenerRolActual: jasmine.createSpy('obtenerRolActual').and.callFake(() => rolActual)
    };

    TestBed.configureTestingModule({
      imports: [IniciarSesionComponent],
      providers: [
        provideRouter([]),
        { provide: ServicioAutenticacion, useValue: servicioAutenticacion }
      ]
    });

    router = TestBed.inject(Router);
    spyOn(router, 'navigateByUrl').and.returnValue(Promise.resolve(true));
  });

  it('redirige a la ruta principal correspondiente al rol recibido', () => {
    const destinos: Array<[RolUsuario, string]> = [
      ['ADMINISTRADOR', '/admin/panel'],
      ['MEDICO', '/medico/agenda'],
      ['PACIENTE', '/paciente/medicos']
    ];

    for (const [rol, destino] of destinos) {
      rolActual = rol;
      (router.navigateByUrl as jasmine.Spy).calls.reset();

      const fixture = TestBed.createComponent(IniciarSesionComponent);
      fixture.componentInstance.formulario.setValue({
        correo: 'persona@medpulse.com',
        contrasena: 'clave-segura'
      });
      fixture.componentInstance.iniciarSesion();

      expect(servicioAutenticacion.login).toHaveBeenCalledWith(
        'persona@medpulse.com',
        'clave-segura'
      );
      expect(router.navigateByUrl).toHaveBeenCalledWith(destino);
      fixture.destroy();
      servicioAutenticacion.login.calls.reset();
    }
  });
});
