import { HttpErrorResponse } from '@angular/common/http';
import { fakeAsync, TestBed, tick } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { CitaPaciente } from '../../core/modelos/citas.model';
import { ServicioCitas } from '../../core/servicios/citas.service';
import { MisCitasComponent } from './mis-citas.component';

describe('MisCitasComponent', () => {
  const cita: CitaPaciente = {
    id: 'cita-1',
    pacienteId: 'paciente-1',
    medicoId: 'medico-1',
    nombrePaciente: 'Ana Paciente',
    nombreMedico: 'Dra. Ana Cardio',
    fechaCita: '2026-12-24',
    horaInicio: '09:30:00',
    horaFin: '10:00:00',
    esTelemedicina: true,
    salaIniciada: true,
    tipoCobertura: 'PARTICULAR',
    precioFinal: 50,
    estado: 'CONFIRMADA',
    enlaceReunion: 'https://ejemplo.test/reunion',
    diagnostico: null,
    receta: null
  };

  function crearServicioCitas(): jasmine.SpyObj<ServicioCitas> {
    return jasmine.createSpyObj<ServicioCitas>('ServicioCitas', [
      'listarMisCitas',
      'cancelarCita'
    ]);
  }

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [MisCitasComponent],
      providers: [provideRouter([])]
    });
  });

  it('muestra la notificación de sala iniciada y abre el enlace de videollamada', () => {
    const servicioCitas = crearServicioCitas();
    servicioCitas.listarMisCitas.and.returnValue(of([cita]));
    TestBed.overrideProvider(ServicioCitas, { useValue: servicioCitas });
    const fixture = TestBed.createComponent(MisCitasComponent);
    fixture.detectChanges();
    const abrirVentana = spyOn(window, 'open');

    fixture.componentInstance.unirseATeleconsulta(cita);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('El médico te espera en la sala');
    expect(fixture.nativeElement.textContent).toContain('Unirse a Videollamada');
    expect(abrirVentana).toHaveBeenCalledWith(
      cita.enlaceReunion ?? '',
      '_blank',
      'noopener,noreferrer'
    );
  });

  it('filtra las citas por médico o estado', () => {
    const servicioCitas = crearServicioCitas();
    servicioCitas.listarMisCitas.and.returnValue(of([cita]));
    TestBed.overrideProvider(ServicioCitas, { useValue: servicioCitas });
    const fixture = TestBed.createComponent(MisCitasComponent);
    fixture.detectChanges();
    const componente = fixture.componentInstance;

    componente.busqueda.setValue('cardio');
    expect(componente.citasFiltradas).toEqual([cita]);
    componente.busqueda.setValue('cancelada');
    expect(componente.citasFiltradas).toEqual([]);
    componente.busqueda.setValue('confirmada');
    expect(componente.citasFiltradas).toEqual([cita]);
  });

  it('muestra diagnóstico y receta de la cita completada directamente en la tarjeta', () => {
    const citaCompletada: CitaPaciente = {
      ...cita,
      estado: 'COMPLETADA',
      salaIniciada: false,
      diagnostico: 'Migraña',
      receta: 'Reposo e hidratación'
    };
    const servicioCitas = crearServicioCitas();
    servicioCitas.listarMisCitas.and.returnValue(of([citaCompletada]));
    TestBed.overrideProvider(ServicioCitas, { useValue: servicioCitas });
    const fixture = TestBed.createComponent(MisCitasComponent);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Diagnóstico y receta');
    expect(fixture.nativeElement.textContent).toContain('Migraña');
    expect(fixture.nativeElement.textContent).toContain('Reposo e hidratación');
  });

  it('continúa consultando mis citas cada 15 segundos', fakeAsync(() => {
    const servicioCitas = crearServicioCitas();
    servicioCitas.listarMisCitas.and.returnValue(of([cita]));
    TestBed.overrideProvider(ServicioCitas, { useValue: servicioCitas });
    const fixture = TestBed.createComponent(MisCitasComponent);
    fixture.detectChanges();

    expect(servicioCitas.listarMisCitas).toHaveBeenCalledTimes(1);
    tick(15_000);
    expect(servicioCitas.listarMisCitas).toHaveBeenCalledTimes(2);

    fixture.destroy();
  }));

  it('muestra el mensaje devuelto por el backend al no poder cancelar', () => {
    const servicioCitas = crearServicioCitas();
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
    TestBed.overrideProvider(ServicioCitas, { useValue: servicioCitas });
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
