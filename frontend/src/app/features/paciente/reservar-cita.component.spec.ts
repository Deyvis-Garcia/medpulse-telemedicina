import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { ServicioCitas } from '../../core/servicios/citas.service';
import { ReservarCitaComponent } from './reservar-cita.component';

describe('ReservarCitaComponent', () => {
  it('selecciona el lunes siguiente cuando hoy es sábado', async () => {
    const servicioCitas = jasmine.createSpyObj<ServicioCitas>('ServicioCitas', [
      'listarEspecialidades',
      'listarMedicos'
    ]);
    servicioCitas.listarEspecialidades.and.returnValue(of([]));
    servicioCitas.listarMedicos.and.returnValue(of([]));

    jasmine.clock().install();
    jasmine.clock().mockDate(new Date(2026, 11, 26, 12));
    try {
      await TestBed.configureTestingModule({
        imports: [ReservarCitaComponent],
        providers: [{ provide: ServicioCitas, useValue: servicioCitas }]
      }).compileComponents();

      const fixture = TestBed.createComponent(ReservarCitaComponent);
      fixture.detectChanges();

      expect(fixture.componentInstance.fecha.value).toBe('2026-12-28');
    } finally {
      jasmine.clock().uninstall();
    }
  });

  it('muestra en la confirmación el precioFinal recibido del backend', async () => {
    const cita = {
      id: 'cita-1',
      pacienteId: 'paciente-1',
      medicoId: 'medico-1',
      fechaCita: '2026-12-24',
      horaInicio: '09:30:00',
      horaFin: '10:00:00',
      esTelemedicina: true,
      tipoCobertura: 'SEGURO_PRIVADO' as const,
      precioFinal: 37.5,
      estado: 'CONFIRMADA',
      enlaceReunion: 'https://ejemplo.test/reunion'
    };
    const servicioCitas = jasmine.createSpyObj<ServicioCitas>('ServicioCitas', [
      'listarEspecialidades',
      'listarMedicos',
      'obtenerDisponibilidad',
      'reservarCita'
    ]);
    servicioCitas.listarEspecialidades.and.returnValue(of([]));
    servicioCitas.listarMedicos.and.returnValue(of([]));
    servicioCitas.obtenerDisponibilidad.and.returnValue(of([]));
    servicioCitas.reservarCita.and.returnValue(of(cita));

    await TestBed.configureTestingModule({
      imports: [ReservarCitaComponent],
      providers: [{ provide: ServicioCitas, useValue: servicioCitas }]
    }).compileComponents();

    const fixture = TestBed.createComponent(ReservarCitaComponent);
    fixture.detectChanges();
    const componente = fixture.componentInstance;
    componente.medicoId.setValue('medico-1');
    componente.fecha.setValue('2026-12-24');
    componente.horaInicio.setValue('09:30:00');
    componente.confirmarReserva();
    fixture.detectChanges();

    expect(servicioCitas.reservarCita).toHaveBeenCalledWith({
      medicoId: 'medico-1',
      fechaCita: '2026-12-24',
      horaInicio: '09:30:00',
      duracionMinutos: 30,
      esTelemedicina: true,
      tipoCobertura: 'PARTICULAR'
    });
    expect(fixture.nativeElement.textContent).toContain('Precio final: 37.5');
  });

  it('consulta disponibilidad al cambiar médico y fecha usando la fecha ISO', async () => {
    const servicioCitas = jasmine.createSpyObj<ServicioCitas>('ServicioCitas', [
      'listarEspecialidades',
      'listarMedicos',
      'obtenerDisponibilidad'
    ]);
    servicioCitas.listarEspecialidades.and.returnValue(of([]));
    servicioCitas.listarMedicos.and.returnValue(of([]));
    servicioCitas.obtenerDisponibilidad.and.returnValue(of([]));
    const logConsola = spyOn(console, 'log');

    await TestBed.configureTestingModule({
      imports: [ReservarCitaComponent],
      providers: [{ provide: ServicioCitas, useValue: servicioCitas }]
    }).compileComponents();

    const fixture = TestBed.createComponent(ReservarCitaComponent);
    fixture.detectChanges();
    const componente = fixture.componentInstance;
    componente.medicoId.setValue('medico-1');
    componente.fecha.setValue('2026-12-28');
    componente.cambioMedico();

    componente.fecha.setValue('2026-12-29');
    componente.cambioFecha();
    fixture.detectChanges();

    expect(servicioCitas.obtenerDisponibilidad.calls.allArgs()).toEqual([
      ['medico-1', '2026-12-28'],
      ['medico-1', '2026-12-29']
    ]);
    expect(fixture.nativeElement.textContent).toContain(
      'No hay horarios disponibles para este día. Prueba otra fecha.'
    );
    expect(logConsola).toHaveBeenCalledWith('Disponibilidad recibida:', []);
  });

  it('asigna la fecha local de hoy si se elige un médico con la fecha vacía', async () => {
    const servicioCitas = jasmine.createSpyObj<ServicioCitas>('ServicioCitas', [
      'listarEspecialidades',
      'listarMedicos',
      'obtenerDisponibilidad'
    ]);
    servicioCitas.listarEspecialidades.and.returnValue(of([]));
    servicioCitas.listarMedicos.and.returnValue(of([]));
    servicioCitas.obtenerDisponibilidad.and.returnValue(of([]));

    await TestBed.configureTestingModule({
      imports: [ReservarCitaComponent],
      providers: [{ provide: ServicioCitas, useValue: servicioCitas }]
    }).compileComponents();

    const componente = TestBed.createComponent(ReservarCitaComponent).componentInstance;
    componente.fecha.setValue('');
    componente.medicoId.setValue('medico-1');
    const fechaHoy = componente.fechaMinima;
    componente.cambioMedico();

    expect(componente.fecha.value).toBe(fechaHoy);
    expect(componente.fecha.value).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(servicioCitas.obtenerDisponibilidad).toHaveBeenCalledWith('medico-1', fechaHoy);
  });

  it('registra el error y muestra el mensaje devuelto por el backend', async () => {
    const errorHttp = new HttpErrorResponse({
      status: 400,
      error: { mensaje: 'La fecha solicitada no es válida.' }
    });
    const servicioCitas = jasmine.createSpyObj<ServicioCitas>('ServicioCitas', [
      'listarEspecialidades',
      'listarMedicos',
      'obtenerDisponibilidad'
    ]);
    servicioCitas.listarEspecialidades.and.returnValue(of([]));
    servicioCitas.listarMedicos.and.returnValue(of([]));
    servicioCitas.obtenerDisponibilidad.and.returnValue(throwError(() => errorHttp));

    await TestBed.configureTestingModule({
      imports: [ReservarCitaComponent],
      providers: [{ provide: ServicioCitas, useValue: servicioCitas }]
    }).compileComponents();

    const errorConsola = spyOn(console, 'error');
    const fixture = TestBed.createComponent(ReservarCitaComponent);
    fixture.detectChanges();
    fixture.componentInstance.medicoId.setValue('medico-1');
    fixture.componentInstance.cambioMedico();
    fixture.detectChanges();

    expect(errorConsola).toHaveBeenCalledWith('Error disponibilidad:', errorHttp);
    expect(fixture.componentInstance.error).toBe('La fecha solicitada no es válida.');
    expect(fixture.nativeElement.textContent).toContain('La fecha solicitada no es válida.');
  });
});
