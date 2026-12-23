import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { ServicioAutenticacion } from '../../core/servicios/auth.service';
import { ServicioCitas } from '../../core/servicios/citas.service';
import { AgendaMedicoComponent } from './agenda-medico.component';

describe('AgendaMedicoComponent', () => {
  it('envía las contraseñas actuales y nuevas al servicio de autenticación', async () => {
    const servicioAutenticacion = jasmine.createSpyObj<ServicioAutenticacion>(
      'ServicioAutenticacion',
      ['cambiarContrasena']
    );
    const servicioCitas = jasmine.createSpyObj<ServicioCitas>('ServicioCitas', [
      'completarConsulta'
    ]);
    servicioAutenticacion.cambiarContrasena.and.returnValue(
      of({ mensaje: 'Contraseña actualizada exitosamente.' })
    );

    await TestBed.configureTestingModule({
      imports: [AgendaMedicoComponent],
      providers: [
        { provide: ServicioAutenticacion, useValue: servicioAutenticacion },
        { provide: ServicioCitas, useValue: servicioCitas }
      ]
    }).compileComponents();

    const fixture = TestBed.createComponent(AgendaMedicoComponent);
    const componente = fixture.componentInstance;
    componente.formularioContrasena.setValue({
      contrasenaActual: 'temporal',
      nuevaContrasena: 'nueva'
    });
    componente.cambiarContrasena();

    expect(servicioAutenticacion.cambiarContrasena).toHaveBeenCalledWith(
      'temporal',
      'nueva'
    );
    expect(componente.exitoContrasena).toBe('Contraseña actualizada exitosamente.');
  });

  it('envía el diagnóstico y la receta al completar una consulta', async () => {
    const servicioAutenticacion = jasmine.createSpyObj<ServicioAutenticacion>(
      'ServicioAutenticacion',
      ['cambiarContrasena']
    );
    const servicioCitas = jasmine.createSpyObj<ServicioCitas>('ServicioCitas', [
      'completarConsulta'
    ]);
    servicioCitas.completarConsulta.and.returnValue(
      of({
        id: 'nota-1',
        citaId: 'cita-1',
        diagnostico: 'Migraña',
        receta: 'Reposo',
        creadoEn: '2026-12-23T12:00:00'
      })
    );

    await TestBed.configureTestingModule({
      imports: [AgendaMedicoComponent],
      providers: [
        { provide: ServicioAutenticacion, useValue: servicioAutenticacion },
        { provide: ServicioCitas, useValue: servicioCitas }
      ]
    }).compileComponents();

    const fixture = TestBed.createComponent(AgendaMedicoComponent);
    const componente = fixture.componentInstance;
    componente.formularioConsulta.setValue({
      citaId: 'cita-1',
      diagnostico: 'Migraña',
      receta: 'Reposo'
    });
    componente.completarConsulta();

    expect(servicioCitas.completarConsulta).toHaveBeenCalledWith('cita-1', {
      diagnostico: 'Migraña',
      receta: 'Reposo'
    });
    expect(componente.exitoConsulta).toBe('La consulta se completó correctamente.');
  });
});
