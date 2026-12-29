import { TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { of, throwError } from 'rxjs';
import { CitaDetallada } from '../../core/modelos/citas.model';
import { ServicioCitas } from '../../core/servicios/citas.service';
import { AgendaMedicoComponent } from './agenda-medico.component';

function fechaConDesplazamiento(dias: number): string {
  const fecha = new Date();
  fecha.setDate(fecha.getDate() + dias);
  const anio = fecha.getFullYear();
  const mes = String(fecha.getMonth() + 1).padStart(2, '0');
  const dia = String(fecha.getDate()).padStart(2, '0');
  return `${anio}-${mes}-${dia}`;
}

function crearCita(
  id: string,
  nombrePaciente: string,
  fechaCita: string,
  horaInicio = '09:00:00'
): CitaDetallada {
  return {
    id,
    pacienteId: `paciente-${id}`,
    medicoId: 'medico-1',
    nombrePaciente,
    nombreMedico: 'Dra. Ana Cardio',
    fechaCita,
    horaInicio,
    horaFin: '09:30:00',
    esTelemedicina: true,
    salaIniciada: false,
    tipoCobertura: 'PARTICULAR',
    precioFinal: 50,
    estado: 'CONFIRMADA',
    enlaceReunion: 'https://ejemplo.test/reunion',
    diagnostico: null,
    receta: null
  };
}

describe('AgendaMedicoComponent', () => {
  function crearServicioCitas(): jasmine.SpyObj<ServicioCitas> {
    const servicioCitas = jasmine.createSpyObj<ServicioCitas>('ServicioCitas', [
      'listarAgendaMedico',
      'completarConsulta',
      'iniciarTeleconsulta'
    ]);
    servicioCitas.listarAgendaMedico.and.returnValue(of([]));
    servicioCitas.completarConsulta.and.returnValue(
      of({
        id: 'nota-1',
        citaId: 'cita-1',
        diagnostico: 'Migraña',
        receta: 'Reposo',
        creadoEn: '2026-12-23T12:00:00'
      })
    );
    servicioCitas.iniciarTeleconsulta.and.returnValue(
      of({
        enlaceReunion: 'https://ejemplo.test/reunion',
        mensaje: 'Teleconsulta iniciada correctamente.'
      })
    );
    return servicioCitas;
  }

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [AgendaMedicoComponent]
    });
  });

  it('carga la agenda con citas futuras y pasadas agrupadas por fecha', () => {
    const citas: CitaDetallada[] = [
      crearCita('pasada', 'Ana Pasada', fechaConDesplazamiento(-1)),
      crearCita('futura', 'Luis Futuro', fechaConDesplazamiento(2)),
      crearCita('hoy', 'Sara Hoy', fechaConDesplazamiento(0), '08:00:00'),
      {
        ...crearCita('cancelada', 'María Cancelada', fechaConDesplazamiento(3)),
        estado: 'CANCELADA'
      },
      {
        ...crearCita('completada', 'Pablo Completado', fechaConDesplazamiento(1)),
        estado: 'COMPLETADA'
      }
    ];
    const servicioCitas = crearServicioCitas();
    servicioCitas.listarAgendaMedico.and.returnValue(of(citas));
    TestBed.overrideProvider(ServicioCitas, { useValue: servicioCitas });
    const fixture = TestBed.createComponent(AgendaMedicoComponent);
    fixture.detectChanges();
    const componente = fixture.componentInstance;

    expect(servicioCitas.listarAgendaMedico).toHaveBeenCalledWith(
      componente.fechaHoy
    );
    expect(componente.fechaDesde.value).toBe(componente.fechaHoy);
    expect(componente.citasProximas.map((cita) => cita.id)).toEqual(['hoy', 'futura']);
    expect(componente.citasHistorial.map((cita) => cita.id)).toEqual([
      'cancelada',
      'completada',
      'pasada'
    ]);
    expect(fixture.nativeElement.textContent).toContain('Sara Hoy');
    expect(fixture.nativeElement.textContent).toContain('Historial (Pasadas, Completadas o Canceladas)');
  });

  it('filtra citas por nombre del paciente', () => {
    const citas = [
      crearCita('cita-1', 'Ana Pérez', fechaConDesplazamiento(1)),
      crearCita('cita-2', 'Luis García', fechaConDesplazamiento(2))
    ];
    const servicioCitas = crearServicioCitas();
    servicioCitas.listarAgendaMedico.and.returnValue(of(citas));
    TestBed.overrideProvider(ServicioCitas, { useValue: servicioCitas });
    const componente = TestBed.createComponent(AgendaMedicoComponent).componentInstance;
    componente.ngOnInit();
    componente.busquedaPaciente.setValue('garcía');

    expect(componente.citasProximas.map((cita) => cita.id)).toEqual(['cita-2']);
  });

  it('muestra un estado vacío cuando el backend responde sin citas', () => {
    const servicioCitas = crearServicioCitas();
    TestBed.overrideProvider(ServicioCitas, { useValue: servicioCitas });
    const fixture = TestBed.createComponent(AgendaMedicoComponent);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('No tienes citas agendadas.');
    expect(fixture.nativeElement.querySelector('[role="alert"]')).toBeNull();
  });

  it('muestra y registra errores HTTP reales al cargar la agenda', () => {
    const errorHttp = new HttpErrorResponse({
      status: 500,
      error: { mensaje: 'No se pudo consultar la agenda.' }
    });
    const servicioCitas = crearServicioCitas();
    servicioCitas.listarAgendaMedico.and.returnValue(
      throwError(() => errorHttp)
    );
    TestBed.overrideProvider(ServicioCitas, { useValue: servicioCitas });
    const errorConsola = spyOn(console, 'error');
    const fixture = TestBed.createComponent(AgendaMedicoComponent);
    fixture.detectChanges();

    expect(fixture.componentInstance.errorAgenda).toBe('No se pudo consultar la agenda.');
    expect(fixture.nativeElement.textContent).toContain('No se pudo consultar la agenda.');
    expect(errorConsola).toHaveBeenCalledWith('Error al cargar la agenda médica:', errorHttp);
  });

  it('completa la consulta usando el ID de la cita elegida', () => {
    const cita = crearCita('cita-1', 'Ana Pérez', fechaConDesplazamiento(1));
    const servicioCitas = crearServicioCitas();
    servicioCitas.listarAgendaMedico.and.returnValue(of([cita]));
    TestBed.overrideProvider(ServicioCitas, { useValue: servicioCitas });
    const componente = TestBed.createComponent(AgendaMedicoComponent).componentInstance;
    componente.abrirModalConsulta(cita);
    componente.formularioConsulta.setValue({
      diagnostico: 'Migraña',
      receta: 'Reposo'
    });
    componente.completarConsulta();

    expect(servicioCitas.completarConsulta).toHaveBeenCalledWith(cita.id, {
      diagnostico: 'Migraña',
      receta: 'Reposo'
    });
    expect(componente.exitoConsulta).toBe('La consulta se completó correctamente.');
    expect(componente.citaSeleccionada).toBeNull();
  });

  it('inicia la teleconsulta y abre el enlace devuelto por el backend', () => {
    const cita = crearCita('cita-1', 'Ana Pérez', fechaConDesplazamiento(1));
    const servicioCitas = crearServicioCitas();
    TestBed.overrideProvider(ServicioCitas, { useValue: servicioCitas });
    const fixture = TestBed.createComponent(AgendaMedicoComponent);
    const componente = fixture.componentInstance;
    const ventana = {
      opener: window,
      location: { href: 'about:blank' },
      close: jasmine.createSpy('close')
    } as unknown as WindowProxy;
    const abrirVentana = spyOn(window, 'open').and.returnValue(ventana);

    componente.iniciarTeleconsulta(cita);

    expect(servicioCitas.iniciarTeleconsulta).toHaveBeenCalledWith(cita.id);
    expect(cita.salaIniciada).toBeTrue();
    expect(abrirVentana).toHaveBeenCalledWith('about:blank', '_blank');
    expect(ventana.location.href).toBe('https://ejemplo.test/reunion');
  });
});
