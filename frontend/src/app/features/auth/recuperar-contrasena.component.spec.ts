import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { ServicioAutenticacion } from '../../core/servicios/auth.service';
import { RecuperarContrasenaComponent } from './recuperar-contrasena.component';

describe('RecuperarContrasenaComponent', () => {
  let servicioAutenticacion: {
    olvideContrasena: jasmine.Spy;
    restablecerContrasena: jasmine.Spy;
  };
  let router: Router;

  beforeEach(() => {
    servicioAutenticacion = {
      olvideContrasena: jasmine
        .createSpy('olvideContrasena')
        .and.returnValue(of({ mensaje: 'Si el correo existe, enviaremos instrucciones.' })),
      restablecerContrasena: jasmine
        .createSpy('restablecerContrasena')
        .and.returnValue(of({ mensaje: 'Contraseña actualizada.' }))
    };

    TestBed.configureTestingModule({
      imports: [RecuperarContrasenaComponent],
      providers: [
        provideRouter([]),
        { provide: ServicioAutenticacion, useValue: servicioAutenticacion }
      ]
    });

    router = TestBed.inject(Router);
    spyOn(router, 'navigateByUrl').and.returnValue(Promise.resolve(true));
  });

  it('envía el correo y muestra el mensaje del backend en el segundo paso', () => {
    const fixture = TestBed.createComponent(RecuperarContrasenaComponent);
    const componente = fixture.componentInstance;
    componente.formularioCorreo.controls.correo.setValue('persona@medpulse.com');

    componente.solicitarRestablecimiento();

    expect(servicioAutenticacion.olvideContrasena).toHaveBeenCalledWith(
      'persona@medpulse.com'
    );
    expect(componente.paso).toBe(2);
    expect(componente.mensajeBackend).toBe('Si el correo existe, enviaremos instrucciones.');
  });

  it('envía el token y la nueva contraseña, y redirige al login', () => {
    const fixture = TestBed.createComponent(RecuperarContrasenaComponent);
    const componente = fixture.componentInstance;
    componente.paso = 2;
    componente.formularioRestablecimiento.setValue({
      token: 'token-recuperacion',
      nuevaContrasena: 'nueva-clave'
    });

    componente.restablecerContrasena();

    expect(servicioAutenticacion.restablecerContrasena).toHaveBeenCalledWith(
      'token-recuperacion',
      'nueva-clave'
    );
    expect(router.navigateByUrl).toHaveBeenCalledWith('/login');
  });
});
