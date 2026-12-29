import { signal } from '@angular/core';
import { By } from '@angular/platform-browser';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { UsuarioSesion } from '../../core/modelos/auth.model';
import { ServicioAutenticacion } from '../../core/servicios/auth.service';
import { ModalCambiarContrasenaComponent } from './modal-cambiar-contrasena.component';
import { BarraNavegacionComponent } from './navbar.component';

describe('BarraNavegacionComponent', () => {
  const perfil = signal<UsuarioSesion | null>({
    id: 'usuario-1',
    nombreCompleto: 'Ana Pérez',
    correo: 'ana@medpulse.com',
    rol: 'PACIENTE'
  });
  const servicioAutenticacion = {
    perfilSesion: perfil.asReadonly(),
    cambiarContrasena: jasmine
      .createSpy('cambiarContrasena')
      .and.returnValue(of({ mensaje: 'Contraseña actualizada exitosamente.' })),
    revocarSesion: jasmine
      .createSpy('revocarSesion')
      .and.returnValue(of({ mensaje: 'Sesión cerrada.' }))
  };

  beforeEach(async () => {
    perfil.set({
      id: 'usuario-1',
      nombreCompleto: 'Ana Pérez',
      correo: 'ana@medpulse.com',
      rol: 'PACIENTE'
    });
    servicioAutenticacion.cambiarContrasena.calls.reset();
    servicioAutenticacion.revocarSesion.calls.reset();

    await TestBed.configureTestingModule({
      imports: [BarraNavegacionComponent],
      providers: [
        provideRouter([]),
        { provide: ServicioAutenticacion, useValue: servicioAutenticacion }
      ]
    }).compileComponents();
  });

  it('muestra iniciales, datos de perfil y el badge del rol en el menú', () => {
    const fixture = TestBed.createComponent(BarraNavegacionComponent);
    fixture.detectChanges();
    fixture.nativeElement.querySelector('[aria-label="Abrir menú de perfil"]').click();
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('AP');
    expect(fixture.nativeElement.textContent).toContain('Ana Pérez');
    expect(fixture.nativeElement.textContent).toContain('ana@medpulse.com');
    expect(fixture.nativeElement.textContent).toContain('Paciente');
  });

  it('abre el modal compartido y envía el cambio de contraseña', () => {
    const fixture = TestBed.createComponent(BarraNavegacionComponent);
    fixture.detectChanges();
    fixture.nativeElement.querySelector('[aria-label="Abrir menú de perfil"]').click();
    fixture.detectChanges();
    const botones = Array.from(fixture.nativeElement.querySelectorAll('button')) as HTMLButtonElement[];
    botones.find((boton) => boton.textContent?.includes('Cambiar contraseña'))?.click();
    fixture.detectChanges();

    const modal = fixture.debugElement.query(
      By.directive(ModalCambiarContrasenaComponent)
    ).componentInstance as ModalCambiarContrasenaComponent;
    modal.formulario.setValue({
      contrasenaActual: 'anterior',
      nuevaContrasena: 'nueva'
    });
    modal.cambiarContrasena();

    expect(servicioAutenticacion.cambiarContrasena).toHaveBeenCalledWith('anterior', 'nueva');
    expect(modal.mensajeExito).toBe('Contraseña actualizada exitosamente.');
  });

  it('revoca la sesión y redirige al login', async () => {
    const fixture = TestBed.createComponent(BarraNavegacionComponent);
    const router = TestBed.inject(Router);
    const navegacion = spyOn(router, 'navigateByUrl').and.returnValue(Promise.resolve(true));

    fixture.componentInstance.cerrarSesion();
    await fixture.whenStable();

    expect(servicioAutenticacion.revocarSesion).toHaveBeenCalled();
    expect(navegacion).toHaveBeenCalledWith('/login');
  });
});
