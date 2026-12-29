import { HttpErrorResponse } from '@angular/common/http';
import { NgTemplateOutlet } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { CitaDetallada } from '../../core/modelos/citas.model';
import { ServicioCitas } from '../../core/servicios/citas.service';

function obtenerFechaLocal(): string {
  const fecha = new Date();
  const anio = fecha.getFullYear();
  const mes = String(fecha.getMonth() + 1).padStart(2, '0');
  const dia = String(fecha.getDate()).padStart(2, '0');
  return `${anio}-${mes}-${dia}`;
}

@Component({
  selector: 'app-agenda-medico',
  standalone: true,
  imports: [NgTemplateOutlet, ReactiveFormsModule],
  templateUrl: './agenda-medico.component.html'
})
export class AgendaMedicoComponent implements OnInit {
  private readonly servicioCitas = inject(ServicioCitas);

  readonly busquedaPaciente = new FormControl('', { nonNullable: true });
  readonly fechaHoy = obtenerFechaLocal();
  readonly fechaDesde = new FormControl(this.fechaHoy, { nonNullable: true });

  readonly formularioConsulta = new FormGroup({
    diagnostico: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required]
    }),
    receta: new FormControl('', { nonNullable: true })
  });

  citas: CitaDetallada[] = [];
  citaSeleccionada: CitaDetallada | null = null;
  cargandoAgenda = false;
  guardandoConsulta = false;
  iniciandoTeleconsultaCitaId: string | null = null;
  mostrarModalConsulta = false;
  errorAgenda: string | null = null;
  errorConsulta: string | null = null;
  exitoConsulta: string | null = null;
  errorTeleconsulta: Record<string, string> = {};

  get citasProximas(): CitaDetallada[] {
    const termino = this.busquedaPaciente.value.trim().toLocaleLowerCase();
    return this.citas
      .filter((cita) =>
        cita.fechaCita >= this.fechaDesde.value &&
        cita.fechaCita >= this.fechaHoy &&
        (cita.estado === 'CONFIRMADA' || cita.estado === 'PENDIENTE') &&
        cita.nombrePaciente.toLocaleLowerCase().includes(termino)
      )
      .sort((primera, segunda) =>
        primera.fechaCita.localeCompare(segunda.fechaCita) ||
        primera.horaInicio.localeCompare(segunda.horaInicio)
      );
  }

  get citasHistorial(): CitaDetallada[] {
    const termino = this.busquedaPaciente.value.trim().toLocaleLowerCase();
    return this.citas
      .filter((cita) =>
        (cita.fechaCita < this.fechaHoy ||
          cita.estado === 'COMPLETADA' ||
          cita.estado === 'CANCELADA') &&
        cita.nombrePaciente.toLocaleLowerCase().includes(termino)
      )
      .sort((primera, segunda) =>
        segunda.fechaCita.localeCompare(primera.fechaCita) ||
        segunda.horaInicio.localeCompare(primera.horaInicio)
      );
  }

  ngOnInit(): void {
    this.cargarAgenda();
  }

  cargarAgenda(): void {
    this.cargandoAgenda = true;
    this.errorAgenda = null;
    this.servicioCitas.listarAgendaMedico(this.fechaDesde.value).subscribe({
      next: (citas) => {
        this.citas = citas;
        this.cargandoAgenda = false;
      },
      error: (error: unknown) => {
        console.error('Error al cargar la agenda médica:', error);
        this.errorAgenda = error instanceof HttpErrorResponse
          ? this.obtenerMensajeError(error, 'No se pudo cargar la agenda.')
          : null;
        this.cargandoAgenda = false;
      }
    });
  }

  abrirModalConsulta(cita: CitaDetallada): void {
    this.citaSeleccionada = cita;
    this.errorConsulta = null;
    this.formularioConsulta.reset();
    this.mostrarModalConsulta = true;
  }

  cerrarModalConsulta(): void {
    if (this.guardandoConsulta) {
      return;
    }
    this.mostrarModalConsulta = false;
    this.citaSeleccionada = null;
    this.errorConsulta = null;
    this.formularioConsulta.reset();
  }

  iniciarTeleconsulta(cita: CitaDetallada): void {
    if (!cita.esTelemedicina || cita.estado !== 'CONFIRMADA' || !cita.enlaceReunion) {
      return;
    }

    const ventana = window.open('about:blank', '_blank');
    if (!ventana) {
      this.errorTeleconsulta[cita.id] =
        'Permite las ventanas emergentes para abrir la videollamada.';
      return;
    }
    ventana.opener = null;
    delete this.errorTeleconsulta[cita.id];
    this.iniciandoTeleconsultaCitaId = cita.id;
    this.servicioCitas.iniciarTeleconsulta(cita.id).subscribe({
      next: (respuesta) => {
        cita.salaIniciada = true;
        this.iniciandoTeleconsultaCitaId = null;
        ventana.location.href = respuesta.enlaceReunion;
      },
      error: (error: unknown) => {
        ventana.close();
        this.errorTeleconsulta[cita.id] = this.obtenerMensajeError(
          error,
          'No se pudo iniciar la teleconsulta.'
        );
        this.iniciandoTeleconsultaCitaId = null;
      }
    });
  }

  completarConsulta(): void {
    const cita = this.citaSeleccionada;
    this.errorConsulta = null;
    if (!cita || this.formularioConsulta.invalid) {
      this.formularioConsulta.markAllAsTouched();
      return;
    }

    this.guardandoConsulta = true;
    const { diagnostico, receta } = this.formularioConsulta.getRawValue();
    this.servicioCitas.completarConsulta(cita.id, { diagnostico, receta }).subscribe({
      next: () => {
        this.guardandoConsulta = false;
        this.exitoConsulta = 'La consulta se completó correctamente.';
        this.cerrarModalConsulta();
        this.cargarAgenda();
      },
      error: (error: unknown) => {
        this.errorConsulta = this.obtenerMensajeError(error, 'No se pudo completar la consulta.');
        this.guardandoConsulta = false;
      }
    });
  }

  etiquetaEstado(estado: string): string {
    const etiquetas: Record<string, string> = {
      CONFIRMADA: 'Confirmada',
      PENDIENTE: 'Pendiente',
      CANCELADA: 'Cancelada',
      COMPLETADA: 'Completada'
    };
    return etiquetas[estado] ?? estado;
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
