import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { PacienteAdmin } from '../../core/modelos/admin.model';
import { ServicioAdmin } from '../../core/servicios/admin.service';
import { PanelAdminComponent } from './panel-admin.component';

describe('PanelAdminComponent', () => {
  let servicioAdmin: jasmine.SpyObj<ServicioAdmin>;

  beforeEach(() => {
    servicioAdmin = jasmine.createSpyObj<ServicioAdmin>('ServicioAdmin', [
      'listarPacientes',
      'actualizarPaciente',
      'listarMedicos',
      'crearMedico',
      'actualizarMedico',
      'listarEspecialidades',
      'crearEspecialidad',
      'registrarHorario'
    ]);
    servicioAdmin.listarPacientes.and.returnValue(of([]));
    servicioAdmin.actualizarPaciente.and.returnValue(
      of({ id: 'paciente-1', nombreCompleto: 'Ana Pérez', correo: 'ana@medpulse.com', activo: true })
    );
    servicioAdmin.listarMedicos.and.returnValue(of([]));
    servicioAdmin.crearMedico.and.returnValue(
      of({
        mensaje: 'Médico registrado exitosamente.',
        medicoId: 'medico-1',
        correo: 'medico@medpulse.com',
        colegiatura: 'CMP-123'
      })
    );
    servicioAdmin.actualizarMedico.and.returnValue(
      of({
        medicoId: 'medico-1',
        usuarioId: 'usuario-1',
        nombreCompleto: 'Luis Pérez',
        correo: 'luis@medpulse.com',
        especialidadId: 1,
        especialidadNombre: 'Cardiología',
        numeroColegiatura: 'CMP-123',
        activo: true
      })
    );
    servicioAdmin.listarEspecialidades.and.returnValue(
      of([{ id: 1, nombre: 'Cardiología', tarifaBase: 100 }])
    );
    servicioAdmin.crearEspecialidad.and.returnValue(
      of({ id: 2, nombre: 'Neurología', tarifaBase: 120 })
    );
    servicioAdmin.registrarHorario.and.returnValue(
      of({
        id: 'horario-1',
        medicoId: 'medico-1',
        diaSemana: 1,
        horaInicio: '09:00',
        horaFin: '17:00'
      })
    );

    TestBed.configureTestingModule({
      imports: [PanelAdminComponent],
      providers: [{ provide: ServicioAdmin, useValue: servicioAdmin }]
    });
  });

  it('busca pacientes por nombre desde el formulario de búsqueda', () => {
    const fixture = TestBed.createComponent(PanelAdminComponent);
    fixture.detectChanges();
    servicioAdmin.listarPacientes.calls.reset();

    fixture.componentInstance.busquedaPacientes.setValue('Ana');
    const formulario = fixture.nativeElement
      .querySelector('#buscar-pacientes')
      .closest('form') as HTMLFormElement;
    formulario.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));

    expect(servicioAdmin.listarPacientes).toHaveBeenCalledWith('Ana');
  });

  it('envía los tres campos del formulario de edición del paciente', () => {
    const fixture = TestBed.createComponent(PanelAdminComponent);
    const componente = fixture.componentInstance;
    const paciente: PacienteAdmin = {
      id: 'paciente-1',
      nombreCompleto: 'Ana Pérez',
      correo: 'ana@medpulse.com',
      activo: true
    };
    fixture.detectChanges();

    componente.abrirEdicionPaciente(paciente);
    componente.formularioEdicion.setValue({
      nombreCompleto: 'Ana García',
      correo: 'ana.garcia@medpulse.com',
      activo: false
    });
    componente.guardarEdicion();

    expect(servicioAdmin.actualizarPaciente).toHaveBeenCalledWith('paciente-1', {
      nombreCompleto: 'Ana García',
      correo: 'ana.garcia@medpulse.com',
      activo: false
    });
    expect(componente.edicionSeleccionada).toBeNull();
  });

  it('registra un médico con la especialidad seleccionada', () => {
    const fixture = TestBed.createComponent(PanelAdminComponent);
    const componente = fixture.componentInstance;
    fixture.detectChanges();
    componente.formularioMedico.setValue({
      nombreCompleto: 'Luis Pérez',
      correo: 'luis@medpulse.com',
      contrasenaTemporal: 'clave-temporal',
      especialidadId: '1',
      numeroColegiatura: 'CMP-123'
    });

    componente.registrarMedico();

    expect(servicioAdmin.crearMedico).toHaveBeenCalledWith({
      nombreCompleto: 'Luis Pérez',
      correo: 'luis@medpulse.com',
      contrasenaTemporal: 'clave-temporal',
      especialidadId: 1,
      numeroColegiatura: 'CMP-123'
    });
    expect(componente.pestanaActiva).toBe('medicos');
    expect(componente.mensajeExito).toBe('Médico registrado exitosamente.');
  });

  it('crea especialidades y registra horarios para el médico seleccionado', () => {
    const fixture = TestBed.createComponent(PanelAdminComponent);
    const componente = fixture.componentInstance;
    fixture.detectChanges();

    componente.formularioEspecialidad.setValue({ nombre: 'Neurología', tarifaBase: 120 });
    componente.registrarEspecialidad();
    expect(servicioAdmin.crearEspecialidad).toHaveBeenCalledWith({
      nombre: 'Neurología',
      tarifaBase: 120
    });

    componente.formularioHorario.setValue({
      medicoId: 'medico-1',
      diaSemana: 1,
      horaInicio: '09:00',
      horaFin: '17:00'
    });
    componente.registrarHorario();
    expect(servicioAdmin.registrarHorario).toHaveBeenCalledWith('medico-1', {
      diaSemana: 1,
      horaInicio: '09:00',
      horaFin: '17:00'
    });
  });
});
