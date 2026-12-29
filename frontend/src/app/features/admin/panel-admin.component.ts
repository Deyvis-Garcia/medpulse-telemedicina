import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { map } from 'rxjs';
import { ServicioAdmin } from '../../core/servicios/admin.service';
import {
  DatosActualizarPaciente,
  DatosCrearEspecialidad,
  DatosCrearMedico,
  DatosRegistrarHorario,
  EspecialidadAdmin,
  MedicoAdmin,
  PacienteAdmin
} from '../../core/modelos/admin.model';

type PestanaAdmin = 'pacientes' | 'medicos' | 'especialidades-horarios';
type EdicionAdmin =
  | { tipo: 'paciente'; id: string }
  | { tipo: 'medico'; id: string };

@Component({
  selector: 'app-panel-admin',
  standalone: true,
  imports: [ReactiveFormsModule],
  templateUrl: './panel-admin.component.html'
})
export class PanelAdminComponent implements OnInit {
  private readonly servicioAdmin = inject(ServicioAdmin);

  readonly busquedaPacientes = new FormControl('', { nonNullable: true });
  readonly busquedaMedicos = new FormControl('', { nonNullable: true });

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
  especialidades: EspecialidadAdmin[] = [];
  cargandoPacientes = false;
  cargandoMedicos = false;
  cargandoEspecialidades = false;
  guardando = false;
  mostrarFormularioMedico = false;
  edicionSeleccionada: EdicionAdmin | null = null;
  errorPacientes: string | null = null;
  errorMedicos: string | null = null;
  errorEspecialidades: string | null = null;
  errorAccion: string | null = null;
  mensajeExito: string | null = null;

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
    const datos: DatosCrearEspecialidad = this.formularioEspecialidad.getRawValue();
    this.servicioAdmin.crearEspecialidad(datos).subscribe({
      next: (especialidad) => {
        this.guardando = false;
        this.formularioEspecialidad.reset();
        this.mensajeExito = `Se creó la especialidad ${especialidad.nombre}.`;
        this.cargarEspecialidades();
      },
      error: (error: unknown) => {
        this.errorAccion = this.obtenerMensajeError(error, 'No se pudo crear la especialidad.');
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
    const datos: DatosRegistrarHorario = datosHorario;
    this.servicioAdmin.registrarHorario(medicoId, datos).subscribe({
      next: () => {
        this.guardando = false;
        this.formularioHorario.reset({
          medicoId,
          diaSemana: 1,
          horaInicio: '',
          horaFin: ''
        });
        this.mensajeExito = 'El horario del médico se registró correctamente.';
      },
      error: (error: unknown) => {
        this.errorAccion = this.obtenerMensajeError(error, 'No se pudo registrar el horario.');
        this.guardando = false;
      }
    });
  }

  cargarMedicos(): void {
    this.cargandoMedicos = true;
    this.errorMedicos = null;
    this.servicioAdmin.listarMedicos(this.busquedaMedicos.value).subscribe({
      next: (medicos) => {
        this.medicos = medicos;
        this.cargandoMedicos = false;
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
