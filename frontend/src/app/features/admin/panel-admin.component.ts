import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { forkJoin, map } from 'rxjs';
import { ServicioAdmin } from '../../core/servicios/admin.service';
import {
  DatosActualizarEspecialidad,
  DatosActualizarHorario,
  DatosActualizarPaciente,
  DatosCrearEspecialidad,
  DatosCrearMedico,
  DatosRegistrarHorario,
  EspecialidadAdmin,
  HorarioMedicoAdmin,
  MedicoAdmin,
  PacienteAdmin
} from '../../core/modelos/admin.model';

type PestanaAdmin = 'pacientes' | 'medicos' | 'especialidades-horarios';
type EdicionAdmin =
  | { tipo: 'paciente'; id: string }
  | { tipo: 'medico'; id: string };
type HorarioMedicoConNombre = HorarioMedicoAdmin & { nombreMedico: string };

@Component({
  selector: 'app-panel-admin',
  standalone: true,
  imports: [ReactiveFormsModule],
  templateUrl: './panel-admin.component.html'
})
export class PanelAdminComponent implements OnInit {
  private readonly servicioAdmin = inject(ServicioAdmin);
  private solicitudHorariosId = 0;

  readonly busquedaPacientes = new FormControl('', { nonNullable: true });
  readonly busquedaMedicos = new FormControl('', { nonNullable: true });
  readonly busquedaHorarios = new FormControl('', { nonNullable: true });

  readonly formularioEdicion = new FormGroup({
    nombreCompleto: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required]
    }),
    correo: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.email]
    }),
    activo: new FormControl(true, { nonNullable: true })
  });

  readonly formularioMedico = new FormGroup({
    nombreCompleto: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required]
    }),
    correo: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.email]
    }),
    contrasenaTemporal: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required]
    }),
    especialidadId: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required]
    }),
    numeroColegiatura: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required]
    })
  });

  readonly formularioEspecialidad = new FormGroup({
    nombre: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required]
    }),
    tarifaBase: new FormControl(0, {
      nonNullable: true,
      validators: [Validators.required, Validators.min(0)]
    })
  });

  readonly formularioHorario = new FormGroup({
    medicoId: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required]
    }),
    diaSemana: new FormControl(1, {
      nonNullable: true,
      validators: [Validators.required, Validators.min(1), Validators.max(7)]
    }),
    horaInicio: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required]
    }),
    horaFin: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required]
    })
  });

  pestanaActiva: PestanaAdmin = 'pacientes';
  pacientes: PacienteAdmin[] = [];
  medicos: MedicoAdmin[] = [];
  medicosParaHorarios: MedicoAdmin[] = [];
  especialidades: EspecialidadAdmin[] = [];
  cargandoPacientes = false;
  cargandoMedicos = false;
  cargandoEspecialidades = false;
  guardando = false;
  mostrarFormularioMedico = false;
  mostrarModalEspecialidad = false;
  mostrarModalHorario = false;
  edicionSeleccionada: EdicionAdmin | null = null;
  errorPacientes: string | null = null;
  errorMedicos: string | null = null;
  errorEspecialidades: string | null = null;
  errorAccion: string | null = null;
  mensajeExito: string | null = null;
  especialidadEnEdicionId: number | null = null;
  horarioEnEdicionId: string | null = null;
  horariosMedico: HorarioMedicoConNombre[] = [];
  cargandoHorarios = false;
  errorHorarios: string | null = null;

  get horariosFiltrados(): HorarioMedicoConNombre[] {
    const termino = this.busquedaHorarios.value.trim().toLocaleLowerCase();
    return this.horariosMedico.filter((horario) =>
      horario.nombreMedico.toLocaleLowerCase().includes(termino)
    );
  }

  ngOnInit(): void {
    this.cargarPacientes();
    this.cargarMedicos();
    this.cargarEspecialidades();
  }

  seleccionarPestana(pestana: PestanaAdmin): void {
    this.pestanaActiva = pestana;
    this.mensajeExito = null;
  }

  cargarPacientes(): void {
    this.cargandoPacientes = true;
    this.errorPacientes = null;
    this.servicioAdmin.listarPacientes(this.busquedaPacientes.value).subscribe({
      next: (pacientes) => {
        this.pacientes = pacientes;
        this.cargandoPacientes = false;
      },
      error: (error: unknown) => {
        this.errorPacientes = this.obtenerMensajeError(
          error,
          'No se pudieron cargar los pacientes.'
        );
        this.cargandoPacientes = false;
      }
    });
  }

  registrarEspecialidad(): void {
    this.errorAccion = null;
    if (this.formularioEspecialidad.invalid) {
      this.formularioEspecialidad.markAllAsTouched();
      return;
    }

    this.guardando = true;
    const datos: DatosCrearEspecialidad | DatosActualizarEspecialidad =
      this.formularioEspecialidad.getRawValue();
    const actualizando = this.especialidadEnEdicionId !== null;
    const solicitud = this.especialidadEnEdicionId === null
      ? this.servicioAdmin.crearEspecialidad(datos)
      : this.servicioAdmin.actualizarEspecialidad(this.especialidadEnEdicionId, datos);
    solicitud.subscribe({
      next: (especialidad) => {
        this.guardando = false;
        this.cancelarEdicionEspecialidad();
        this.mensajeExito = actualizando
          ? `Se actualizó la especialidad ${especialidad.nombre}.`
          : `Se creó la especialidad ${especialidad.nombre}.`;
        this.cargarEspecialidades();
      },
      error: (error: unknown) => {
        this.errorAccion = this.obtenerMensajeError(
          error,
          actualizando
            ? 'No se pudo actualizar la especialidad.'
            : 'No se pudo crear la especialidad.'
        );
        this.guardando = false;
      }
    });
  }

  registrarHorario(): void {
    this.errorAccion = null;
    if (this.formularioHorario.invalid) {
      this.formularioHorario.markAllAsTouched();
      return;
    }

    this.guardando = true;
    const { medicoId, ...datosHorario } = this.formularioHorario.getRawValue();
    const datos: DatosRegistrarHorario | DatosActualizarHorario = datosHorario;
    const actualizando = this.horarioEnEdicionId !== null;
    const solicitud = this.horarioEnEdicionId
      ? this.servicioAdmin.actualizarHorario(this.horarioEnEdicionId, datos)
      : this.servicioAdmin.crearHorarioMedico(medicoId, datos);
    solicitud.subscribe({
      next: () => {
        this.guardando = false;
        this.cancelarEdicionHorario();
        this.mensajeExito = 'El horario del médico se guardó correctamente.';
        this.cargarHorariosMedicos();
      },
      error: (error: unknown) => {
        this.errorAccion = this.obtenerMensajeError(
          error,
          actualizando
            ? 'No se pudo actualizar el horario.'
            : 'No se pudo registrar el horario.'
        );
        this.guardando = false;
      }
    });
  }

  cargarMedicos(): void {
    this.cargandoMedicos = true;
    this.errorMedicos = null;
    const nombre = this.busquedaMedicos.value;
    this.servicioAdmin.listarMedicos(nombre).subscribe({
      next: (medicos) => {
        this.medicos = medicos;
        this.cargandoMedicos = false;
        if (!nombre.trim()) {
          this.medicosParaHorarios = medicos;
          this.cargarHorariosMedicos();
        }
      },
      error: (error: unknown) => {
        this.errorMedicos = this.obtenerMensajeError(error, 'No se pudieron cargar los médicos.');
        this.cargandoMedicos = false;
      }
    });
  }

  cargarEspecialidades(): void {
    this.cargandoEspecialidades = true;
    this.errorEspecialidades = null;
    this.servicioAdmin.listarEspecialidades().subscribe({
      next: (especialidades) => {
        this.especialidades = especialidades;
        this.cargandoEspecialidades = false;
      },
      error: (error: unknown) => {
        this.errorEspecialidades = this.obtenerMensajeError(
          error,
          'No se pudieron cargar las especialidades.'
        );
        this.cargandoEspecialidades = false;
      }
    });
  }

  editarEspecialidad(especialidad: EspecialidadAdmin): void {
    this.errorAccion = null;
    this.especialidadEnEdicionId = especialidad.id;
    this.formularioEspecialidad.setValue({
      nombre: especialidad.nombre,
      tarifaBase: especialidad.tarifaBase
    });
    this.mostrarModalEspecialidad = true;
  }

  abrirNuevaEspecialidad(): void {
    this.especialidadEnEdicionId = null;
    this.formularioEspecialidad.reset({ nombre: '', tarifaBase: 0 });
    this.errorAccion = null;
    this.mostrarModalEspecialidad = true;
  }

  cancelarEdicionEspecialidad(): void {
    this.especialidadEnEdicionId = null;
    this.formularioEspecialidad.reset({ nombre: '', tarifaBase: 0 });
    this.errorAccion = null;
    this.mostrarModalEspecialidad = false;
  }

  eliminarEspecialidad(especialidad: EspecialidadAdmin): void {
    if (!window.confirm(`¿Eliminar la especialidad ${especialidad.nombre}?`)) {
      return;
    }

    this.errorAccion = null;
    this.servicioAdmin.eliminarEspecialidad(especialidad.id).subscribe({
      next: () => {
        if (this.especialidadEnEdicionId === especialidad.id) {
          this.cancelarEdicionEspecialidad();
        }
        this.mensajeExito = `Se eliminó la especialidad ${especialidad.nombre}.`;
        this.cargarEspecialidades();
      },
      error: (error: unknown) => {
        this.errorAccion = this.obtenerMensajeError(
          error,
          'No se pudo eliminar la especialidad.'
        );
      }
    });
  }

  cambioMedicoHorario(): void {
    const medicoId = this.formularioHorario.controls.medicoId.value;
    this.horarioEnEdicionId = null;
    this.formularioHorario.reset({
      medicoId,
      diaSemana: 1,
      horaInicio: '',
      horaFin: ''
    });
  }

  cargarHorariosMedicos(): void {
    const solicitudId = ++this.solicitudHorariosId;
    if (this.medicosParaHorarios.length === 0) {
      this.horariosMedico = [];
      this.errorHorarios = null;
      this.cargandoHorarios = false;
      return;
    }

    this.cargandoHorarios = true;
    this.errorHorarios = null;
    const solicitudes = this.medicosParaHorarios.map((medico) =>
      this.servicioAdmin.listarHorariosMedico(medico.medicoId).pipe(
        map((horarios) => horarios.map((horario) => ({
          ...horario,
          nombreMedico: medico.nombreCompleto
        })))
      )
    );
    forkJoin(solicitudes).subscribe({
      next: (horariosPorMedico) => {
        if (solicitudId !== this.solicitudHorariosId) {
          return;
        }
        this.horariosMedico = horariosPorMedico.flat();
        this.cargandoHorarios = false;
      },
      error: (error: unknown) => {
        if (solicitudId !== this.solicitudHorariosId) {
          return;
        }
        this.errorHorarios = this.obtenerMensajeError(
          error,
          'No se pudieron cargar los horarios del médico.'
        );
        this.cargandoHorarios = false;
      }
    });
  }

  editarHorario(horario: HorarioMedicoAdmin): void {
    this.errorAccion = null;
    this.horarioEnEdicionId = horario.id;
    this.formularioHorario.setValue({
      medicoId: horario.medicoId,
      diaSemana: horario.diaSemana,
      horaInicio: horario.horaInicio.slice(0, 5),
      horaFin: horario.horaFin.slice(0, 5)
    });
    this.mostrarModalHorario = true;
  }

  abrirNuevoHorario(): void {
    this.horarioEnEdicionId = null;
    this.formularioHorario.reset({
      medicoId: '',
      diaSemana: 1,
      horaInicio: '',
      horaFin: ''
    });
    this.errorAccion = null;
    this.mostrarModalHorario = true;
  }

  cancelarEdicionHorario(): void {
    this.horarioEnEdicionId = null;
    this.formularioHorario.reset({
      medicoId: '',
      diaSemana: 1,
      horaInicio: '',
      horaFin: ''
    });
    this.errorAccion = null;
    this.mostrarModalHorario = false;
  }

  eliminarHorario(horario: HorarioMedicoAdmin): void {
    if (!window.confirm('¿Eliminar este horario médico?')) {
      return;
    }

    this.errorAccion = null;
    this.servicioAdmin.eliminarHorario(horario.id).subscribe({
      next: () => {
        if (this.horarioEnEdicionId === horario.id) {
          this.cancelarEdicionHorario();
        }
        this.mensajeExito = 'Se eliminó el horario médico.';
        this.cargarHorariosMedicos();
      },
      error: (error: unknown) => {
        this.errorAccion = this.obtenerMensajeError(
          error,
          'No se pudo eliminar el horario médico.'
        );
      }
    });
  }

  abrirEdicionPaciente(paciente: PacienteAdmin): void {
    this.edicionSeleccionada = { tipo: 'paciente', id: paciente.id };
    this.inicializarFormularioEdicion(paciente);
  }

  abrirEdicionMedico(medico: MedicoAdmin): void {
    this.edicionSeleccionada = { tipo: 'medico', id: medico.medicoId };
    this.inicializarFormularioEdicion(medico);
  }

  cerrarEdicion(): void {
    this.edicionSeleccionada = null;
    this.errorAccion = null;
  }

  guardarEdicion(): void {
    const edicion = this.edicionSeleccionada;
    if (!edicion) {
      return;
    }

    this.errorAccion = null;
    if (this.formularioEdicion.invalid) {
      this.formularioEdicion.markAllAsTouched();
      return;
    }

    this.guardando = true;
    const datos: DatosActualizarPaciente = this.formularioEdicion.getRawValue();
    const solicitud =
      edicion.tipo === 'paciente'
        ? this.servicioAdmin.actualizarPaciente(
            edicion.id,
            datos
          ).pipe(map(() => undefined))
        : this.servicioAdmin.actualizarMedico(
            edicion.id,
            datos
          ).pipe(map(() => undefined));

    solicitud.subscribe({
      next: () => {
        this.guardando = false;
        this.cerrarEdicion();
        if (edicion.tipo === 'paciente') {
          this.cargarPacientes();
        } else {
          this.cargarMedicos();
        }
        this.mensajeExito = 'Los datos se actualizaron correctamente.';
      },
      error: (error: unknown) => {
        this.errorAccion = this.obtenerMensajeError(error, 'No se pudieron guardar los cambios.');
        this.guardando = false;
      }
    });
  }

  registrarMedico(): void {
    this.errorAccion = null;
    if (this.formularioMedico.invalid) {
      this.formularioMedico.markAllAsTouched();
      return;
    }

    this.guardando = true;
    const datosFormulario = this.formularioMedico.getRawValue();
    const datos: DatosCrearMedico = {
      ...datosFormulario,
      especialidadId: Number(datosFormulario.especialidadId)
    };

    this.servicioAdmin.crearMedico(datos).subscribe({
      next: (respuesta) => {
        this.guardando = false;
        this.mostrarFormularioMedico = false;
        this.formularioMedico.reset();
        this.pestanaActiva = 'medicos';
        this.mensajeExito = respuesta.mensaje;
        this.cargarMedicos();
      },
      error: (error: unknown) => {
        this.errorAccion = this.obtenerMensajeError(error, 'No se pudo registrar al médico.');
        this.guardando = false;
      }
    });
  }

  textoEstado(activo: boolean): string {
    return activo ? 'Activo' : 'Inactivo';
  }

  textoDiaSemana(diaSemana: number): string {
    return ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'][
      diaSemana - 1
    ] ?? 'Día inválido';
  }

  private inicializarFormularioEdicion(
    registro: Pick<PacienteAdmin, 'nombreCompleto' | 'correo' | 'activo'>
  ): void {
    this.errorAccion = null;
    this.formularioEdicion.setValue({
      nombreCompleto: registro.nombreCompleto,
      correo: registro.correo,
      activo: registro.activo
    });
  }

  private obtenerMensajeError(error: unknown, mensajePredeterminado: string): string {
    if (!(error instanceof HttpErrorResponse)) {
      return mensajePredeterminado;
    }

    const cuerpo: unknown = error.error;
    if (typeof cuerpo === 'string' && cuerpo.trim()) {
      return cuerpo;
    }
    if (typeof cuerpo === 'object' && cuerpo !== null) {
      const datos = cuerpo as Record<string, unknown>;
      const mensaje = datos['mensaje'] ?? datos['message'];
      if (typeof mensaje === 'string') {
        return mensaje;
      }
    }

    return mensajePredeterminado;
  }
}
