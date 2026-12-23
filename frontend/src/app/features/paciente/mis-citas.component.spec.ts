import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { CitaPaciente } from '../../core/modelos/citas.model';
import { ServicioCitas } from '../../core/servicios/citas.service';
import { MisCitasComponent } from './mis-citas.component';

describe('MisCitasComponent', () => {
  const enlaceReunion = 'https://ejemplo.test/reunion';
  const cita: CitaPaciente = {
    id: 'cita-1',
    pacienteId: 'paciente-1',
    medicoId: 'medico-1',
    fechaCita: '2026-12-24',
    horaInicio: '09:30:00',
    horaFin: '10:00:00',
    esTelemedicina: true,
    tipoCobertura: 'PARTICULAR',
    precioFinal: 50,
    estado: 'CONFIRMADA',
    enlaceReunion
  };

  it('lista citas con estado y abre una teleconsulta en una pestaña nueva', async () => {
    const servicioCitas = jasmine.createSpyObj<ServicioCitas>('ServicioCitas', [
      'listarMisCitas',
      'cancelarCita'
    ]);
    servicioCitas.listarMisCitas.and.returnValue(of([cita]));

    await TestBed.configureTestingModule({
      imports: [MisCitasComponent],
      providers: [provideRouter([]), { provide: ServicioCitas, useValue: servicioCitas }]
    }).compileComponents();

    const fixture = TestBed.createComponent(MisCitasComponent);
    fixture.detectChanges();
    const componente = fixture.componentInstance;
    const abrirVentana = spyOn(window, 'open');

    componente.unirseATeleconsulta(cita);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Confirmada');
    expect(fixture.nativeElement.textContent).toContain('Unirse a Teleconsulta');
    expect(abrirVentana).toHaveBeenCalledWith(
      enlaceReunion,
      '_blank',
      'noopener,noreferrer'
    );
  });

  it('muestra el mensaje devuelto por el backend al no poder cancelar', async () => {
    const servicioCitas = jasmine.createSpyObj<ServicioCitas>('ServicioCitas', [
      'listarMisCitas',
      'cancelarCita'
    ]);
    servicioCitas.listarMisCitas.and.returnValue(of([cita]));
    servicioCitas.cancelarCita.and.returnValue(
      throwError(
        () =>
          new HttpErrorResponse({
            status: 400,
            error: { mensaje: 'No se puede cancelar una cita con menos de 2 horas de anticipación.' }
          })
      )
    );

    await TestBed.configureTestingModule({
      imports: [MisCitasComponent],
      providers: [provideRouter([]), { provide: ServicioCitas, useValue: servicioCitas }]
    }).compileComponents();

    const fixture = TestBed.createComponent(MisCitasComponent);
    fixture.detectChanges();
    fixture.componentInstance.cancelarCita(cita);
    fixture.detectChanges();

    expect(servicioCitas.cancelarCita).toHaveBeenCalledWith(cita.id);
    expect(fixture.nativeElement.textContent).toContain(
      'No se puede cancelar una cita con menos de 2 horas de anticipación.'
    );
  });
});
