import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import {
  BloqueHorario,
  EspecialidadCita,
  MedicoCita,
  RespuestaCita,
  TipoCobertura
} from '../../core/modelos/citas.model';
import { ServicioCitas } from '../../core/servicios/citas.service';

@Component({
  selector: 'app-reservar-cita',
  standalone: true,
  imports: [ReactiveFormsModule],
  templateUrl: './reservar-cita.component.html'
})
export class ReservarCitaComponent implements OnInit {
  private readonly servicioCitas = inject(ServicioCitas);
  private solicitudDisponibilidadId = 0;

  readonly especialidadId = new FormControl('', { nonNullable: true });
  readonly medicoId = new FormControl('', { nonNullable: true });
  readonly fecha = new FormControl(this.obtenerFechaLaborableInicial(), {
    nonNullable: true,
    validators: [Validators.required]
  });
  readonly horaInicio = new FormControl('', { nonNullable: true });
  readonly esTelemedicina = new FormControl(true, { nonNullable: true });
  readonly tipoCobertura = new FormControl<TipoCobertura>('PARTICULAR', {
    nonNullable: true
  });

  especialidades: EspecialidadCita[] = [];
  medicos: MedicoCita[] = [];
  bloques: BloqueHorario[] = [];
  reservaConfirmada: RespuestaCita | null = null;
  cargandoMedicos = false;
  cargandoDisponibilidad = false;
  guardando = false;
  disponibilidadCargada = false;
  error: string | null = null;
  readonly fechaMinima = this.obtenerFechaLocal();

  ngOnInit(): void {
    this.servicioCitas.listarEspecialidades().subscribe({
      next: (especialidades) => {
        this.especialidades = especialidades;
      },
      error: (error: unknown) => {
        this.error = this.obtenerMensajeError(error, 'No se pudieron cargar las especialidades.');
      }
    });
    this.cargarMedicos();
  }

  filtrarMedicos(): void {
    this.medicoId.setValue('');
    this.limpiarDisponibilidad();
    this.reservaConfirmada = null;
    const especialidadSeleccionada = this.especialidadId.value;
    this.cargarMedicos(especialidadSeleccionada ? Number(especialidadSeleccionada) : undefined);
  }

  cambioMedico(): void {
    this.limpiarDisponibilidad();
    this.reservaConfirmada = null;
    if (!this.fecha.value) {
      this.fecha.setValue(this.obtenerFechaLocal());
    }
    if (this.medicoId.value && this.fecha.valid) {
      this.cargarDisponibilidad();
    }
  }

  cambioFecha(): void {
    this.limpiarDisponibilidad();
    this.reservaConfirmada = null;
    if (this.medicoId.value && this.fecha.valid) {
      this.cargarDisponibilidad();
    }
  }

  seleccionarBloque(bloque: BloqueHorario): void {
    if (!bloque.disponible) {
      return;
    }

    this.horaInicio.setValue(bloque.horaInicio);
    this.reservaConfirmada = null;
    this.error = null;
  }

  cargarDisponibilidad(): void {
    this.error = null;
    this.horaInicio.setValue('');

    if (!this.medicoId.value || this.fecha.invalid) {
      this.fecha.markAsTouched();
      return;
    }

    this.cargandoDisponibilidad = true;
    this.disponibilidadCargada = false;
    this.bloques = [];
    const solicitudId = ++this.solicitudDisponibilidadId;
    this.servicioCitas.obtenerDisponibilidad(this.medicoId.value, this.fecha.value).subscribe({
      next: (data) => {
        if (solicitudId !== this.solicitudDisponibilidadId) {
          return;
        }
        console.log('Disponibilidad recibida:', data);
        this.bloques = data;
        this.disponibilidadCargada = true;
        this.cargandoDisponibilidad = false;
      },
      error: (err: unknown) => {
        if (solicitudId !== this.solicitudDisponibilidadId) {
          return;
        }
        console.error('Error disponibilidad:', err);
        this.error = this.obtenerMensajeError(err, 'No se pudieron cargar los horarios.');
        this.cargandoDisponibilidad = false;
      }
    });
  }

  confirmarReserva(): void {
    this.error = null;
    if (!this.medicoId.value || this.fecha.invalid || !this.horaInicio.value) {
      return;
    }

    this.guardando = true;
    this.servicioCitas
      .reservarCita({
        medicoId: this.medicoId.value,
        fechaCita: this.fecha.value,
        horaInicio: this.horaInicio.value,
        duracionMinutos: 30,
        esTelemedicina: this.esTelemedicina.value,
        tipoCobertura: this.tipoCobertura.value
      })
      .subscribe({
        next: (respuesta) => {
          this.reservaConfirmada = respuesta;
          this.horaInicio.setValue('');
          this.guardando = false;
          this.cargarDisponibilidad();
        },
        error: (error: unknown) => {
          this.error = this.obtenerMensajeError(error, 'No se pudo confirmar la reserva.');
          this.guardando = false;
        }
      });
  }

  private cargarMedicos(especialidadId?: number): void {
    this.cargandoMedicos = true;
    this.error = null;
    this.servicioCitas.listarMedicos(especialidadId).subscribe({
      next: (medicos) => {
        this.medicos = medicos;
        this.cargandoMedicos = false;
      },
      error: (error: unknown) => {
        this.error = this.obtenerMensajeError(error, 'No se pudieron cargar los médicos.');
        this.cargandoMedicos = false;
      }
    });
  }

  private limpiarDisponibilidad(): void {
    this.solicitudDisponibilidadId++;
    this.cargandoDisponibilidad = false;
    this.horaInicio.setValue('');
    this.bloques = [];
    this.disponibilidadCargada = false;
  }

  private obtenerFechaLocal(): string {
    return this.formatearFechaLocal(new Date());
  }

  private obtenerFechaLaborableInicial(): string {
    const fecha = new Date();
    while (fecha.getDay() === 0 || fecha.getDay() === 6) {
      fecha.setDate(fecha.getDate() + 1);
    }
    return this.formatearFechaLocal(fecha);
  }

  private formatearFechaLocal(fecha: Date): string {
    const anio = fecha.getFullYear();
    const mes = String(fecha.getMonth() + 1).padStart(2, '0');
    const dia = String(fecha.getDate()).padStart(2, '0');
    return `${anio}-${mes}-${dia}`;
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
