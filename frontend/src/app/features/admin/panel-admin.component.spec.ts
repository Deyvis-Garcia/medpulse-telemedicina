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
      'actualizarEspecialidad',
      'eliminarEspecialidad',
      'listarHorariosMedico',
      'crearHorarioMedico',
      'actualizarHorario',
      'eliminarHorario'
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
    servicioAdmin.actualizarEspecialidad.and.returnValue(
      of({ id: 1, nombre: 'Cardiología', tarifaBase: 130 })
    );
    servicioAdmin.eliminarEspecialidad.and.returnValue(of(void 0));
    servicioAdmin.listarHorariosMedico.and.returnValue(of([]));
    servicioAdmin.crearHorarioMedico.and.returnValue(
      of({
        id: 'horario-1',
        medicoId: 'medico-1',
        diaSemana: 1,
        horaInicio: '09:00',
        horaFin: '17:00'
      })
    );
    servicioAdmin.actualizarHorario.and.returnValue(
      of({
        id: 'horario-1',
        medicoId: 'medico-1',
        diaSemana: 1,
        horaInicio: '09:00',
        horaFin: '17:00'
      })
    );
    servicioAdmin.eliminarHorario.and.returnValue(of(void 0));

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

    componente.abrirNuevaEspecialidad();
    expect(componente.mostrarModalEspecialidad).toBeTrue();
    componente.formularioEspecialidad.setValue({ nombre: 'Neurología', tarifaBase: 120 });
    componente.registrarEspecialidad();
    expect(servicioAdmin.crearEspecialidad).toHaveBeenCalledWith({
      nombre: 'Neurología',
      tarifaBase: 120
    });
    expect(componente.mostrarModalEspecialidad).toBeFalse();
    expect(componente.formularioEspecialidad.getRawValue()).toEqual({
      nombre: '',
      tarifaBase: 0
    });

    componente.abrirNuevoHorario();
    expect(componente.mostrarModalHorario).toBeTrue();
    componente.formularioHorario.setValue({
      medicoId: 'medico-1',
      diaSemana: 1,
      horaInicio: '09:00',
      horaFin: '17:00'
    });
    componente.registrarHorario();
    expect(servicioAdmin.crearHorarioMedico).toHaveBeenCalledWith('medico-1', {
      diaSemana: 1,
      horaInicio: '09:00',
      horaFin: '17:00'
    });
    expect(componente.mostrarModalHorario).toBeFalse();
    expect(componente.formularioHorario.getRawValue()).toEqual({
      medicoId: '',
      diaSemana: 1,
      horaInicio: '',
      horaFin: ''
    });
  });

  it('cierra y limpia los formularios al cancelar los modales', () => {
    const fixture = TestBed.createComponent(PanelAdminComponent);
    const componente = fixture.componentInstance;
    fixture.detectChanges();

    componente.abrirNuevaEspecialidad();
    componente.formularioEspecialidad.setValue({ nombre: 'Cardiología', tarifaBase: 100 });
    componente.cancelarEdicionEspecialidad();

    expect(componente.mostrarModalEspecialidad).toBeFalse();
    expect(componente.formularioEspecialidad.getRawValue()).toEqual({
      nombre: '',
      tarifaBase: 0
    });

    componente.abrirNuevoHorario();
    componente.formularioHorario.setValue({
      medicoId: 'medico-1',
      diaSemana: 3,
      horaInicio: '09:00',
      horaFin: '17:00'
    });
    componente.cancelarEdicionHorario();

    expect(componente.mostrarModalHorario).toBeFalse();
    expect(componente.formularioHorario.getRawValue()).toEqual({
      medicoId: '',
      diaSemana: 1,
      horaInicio: '',
      horaFin: ''
    });
  });

  it('carga horarios al seleccionar médico y actualiza la especialidad desde el formulario', () => {
    servicioAdmin.listarMedicos.and.returnValue(
      of([{
        medicoId: 'medico-1',
        usuarioId: 'usuario-1',
        nombreCompleto: 'Luis Pérez',
        correo: 'luis@medpulse.com',
        especialidadId: 1,
        especialidadNombre: 'Cardiología',
        numeroColegiatura: 'CMP-123',
        activo: true
      }])
    );
    const fixture = TestBed.createComponent(PanelAdminComponent);
    const componente = fixture.componentInstance;
    fixture.detectChanges();

    componente.editarEspecialidad({ id: 1, nombre: 'Cardiología', tarifaBase: 100 });
    expect(componente.mostrarModalEspecialidad).toBeTrue();
    componente.formularioEspecialidad.setValue({ nombre: 'Cardiología', tarifaBase: 130 });
    componente.registrarEspecialidad();
    expect(servicioAdmin.actualizarEspecialidad).toHaveBeenCalledWith(1, {
      nombre: 'Cardiología',
      tarifaBase: 130
    });
    expect(componente.mostrarModalEspecialidad).toBeFalse();

    componente.formularioHorario.controls.medicoId.setValue('medico-1');
    componente.cambioMedicoHorario();
    expect(servicioAdmin.listarHorariosMedico).toHaveBeenCalledWith('medico-1');

    componente.editarHorario({
      id: 'horario-1',
      medicoId: 'medico-1',
      diaSemana: 2,
      horaInicio: '10:00:00',
      horaFin: '14:00:00'
    });
    expect(componente.mostrarModalHorario).toBeTrue();
    expect(componente.formularioHorario.controls.horaInicio.value).toBe('10:00');
    componente.registrarHorario();
    expect(servicioAdmin.actualizarHorario).toHaveBeenCalledWith('horario-1', {
      diaSemana: 2,
      horaInicio: '10:00',
      horaFin: '14:00'
    });
    expect(componente.mostrarModalHorario).toBeFalse();
  });

  it('carga horarios de todos los médicos y permite filtrarlos por nombre', () => {
    const medicos = [
      {
        medicoId: 'medico-1',
        usuarioId: 'usuario-1',
        nombreCompleto: 'Ana García',
        correo: 'ana@medpulse.com',
        especialidadId: 1,
        especialidadNombre: 'Cardiología',
        numeroColegiatura: 'CMP-123',
        activo: true
      },
      {
        medicoId: 'medico-2',
        usuarioId: 'usuario-2',
        nombreCompleto: 'Luis Pérez',
        correo: 'luis@medpulse.com',
        especialidadId: 2,
        especialidadNombre: 'Neurología',
        numeroColegiatura: 'CMP-456',
        activo: true
      }
    ];
    servicioAdmin.listarMedicos.and.returnValue(of(medicos));
    servicioAdmin.listarHorariosMedico.and.callFake((medicoId) =>
      of([{
        id: `horario-${medicoId}`,
        medicoId,
        diaSemana: 1,
        horaInicio: '09:00:00',
        horaFin: '12:00:00'
      }])
    );
    const fixture = TestBed.createComponent(PanelAdminComponent);
    fixture.detectChanges();
    const componente = fixture.componentInstance;

    expect(componente.horariosMedico.map((horario) => horario.nombreMedico)).toEqual([
      'Ana García',
      'Luis Pérez'
    ]);
    componente.busquedaHorarios.setValue('ana');
    expect(componente.horariosFiltrados.map((horario) => horario.medicoId)).toEqual([
      'medico-1'
    ]);
  });
});
