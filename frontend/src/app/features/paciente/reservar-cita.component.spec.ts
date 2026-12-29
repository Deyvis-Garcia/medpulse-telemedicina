import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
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
});
