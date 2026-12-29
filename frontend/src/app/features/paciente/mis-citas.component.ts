import { HttpErrorResponse } from '@angular/common/http';
import { NgClass, NgTemplateOutlet } from '@angular/common';
import { Component, DestroyRef, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { EMPTY, catchError, interval, switchMap } from 'rxjs';
import { CitaPaciente } from '../../core/modelos/citas.model';
import { ServicioCitas } from '../../core/servicios/citas.service';

function obtenerFechaLocal(): string {
  const fecha = new Date();
  const anio = fecha.getFullYear();
  const mes = String(fecha.getMonth() + 1).padStart(2, '0');
  const dia = String(fecha.getDate()).padStart(2, '0');
  return `${anio}-${mes}-${dia}`;
}

@Component({
  selector: 'app-mis-citas',
  standalone: true,
  imports: [NgClass, NgTemplateOutlet, ReactiveFormsModule, RouterLink],
  templateUrl: './mis-citas.component.html'
})
export class MisCitasComponent implements OnInit {
  private readonly servicioCitas = inject(ServicioCitas);
  private readonly destroyRef = inject(DestroyRef);

  readonly busqueda = new FormControl('', { nonNullable: true });
  readonly fechaHoy = obtenerFechaLocal();

  citas: CitaPaciente[] = [];
  erroresCancelacion: Record<string, string> = {};
  cargando = false;
  cancelandoCitaId: string | null = null;
  error: string | null = null;

  get citasFiltradas(): CitaPaciente[] {
    const termino = this.busqueda.value.trim().toLocaleLowerCase();
    if (!termino) {
      return this.citas;
    }

    return this.citas.filter((cita) =>
      `${this.nombreMedico(cita)} ${this.etiquetaEstado(cita.estado)} ${cita.estado}`
        .toLocaleLowerCase()
        .includes(termino)
    );
  }

  get citasProximas(): CitaPaciente[] {
    return this.citasFiltradas
      .filter((cita) =>
        (cita.estado === 'CONFIRMADA' || cita.estado === 'PENDIENTE') &&
        cita.fechaCita >= this.fechaHoy
      )
      .sort((primera, segunda) =>
        primera.fechaCita.localeCompare(segunda.fechaCita) ||
        primera.horaInicio.localeCompare(segunda.horaInicio)
      );
  }

  get citasHistorial(): CitaPaciente[] {
    return this.citasFiltradas
      .filter((cita) =>
        cita.fechaCita < this.fechaHoy ||
        cita.estado === 'COMPLETADA' ||
        cita.estado === 'CANCELADA'
      )
      .sort((primera, segunda) =>
        segunda.fechaCita.localeCompare(primera.fechaCita) ||
        segunda.horaInicio.localeCompare(primera.horaInicio)
      );
  }

  ngOnInit(): void {
    this.cargarCitas();
    interval(15_000)
      .pipe(
        switchMap(() =>
          this.servicioCitas.listarMisCitas().pipe(
            catchError((error: unknown) => {
              this.error = this.obtenerMensajeError(error, 'No se pudieron actualizar tus citas.');
              return EMPTY;
            })
          )
        ),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe((citas) => {
        this.citas = citas;
        this.error = null;
      });
  }

  cargarCitas(): void {
    this.cargando = true;
    this.error = null;
    this.servicioCitas.listarMisCitas().subscribe({
      next: (citas) => {
        this.citas = citas;
        this.erroresCancelacion = {};
        this.cargando = false;
      },
      error: (error: unknown) => {
        this.error = this.obtenerMensajeError(error, 'No se pudieron cargar tus citas.');
        this.cargando = false;
      }
    });
  }

  cancelarCita(cita: CitaPaciente): void {
    this.cancelandoCitaId = cita.id;
    delete this.erroresCancelacion[cita.id];
    this.servicioCitas.cancelarCita(cita.id).subscribe({
      next: () => {
        this.cancelandoCitaId = null;
        this.cargarCitas();
      },
      error: (error: unknown) => {
        this.erroresCancelacion[cita.id] = this.obtenerMensajeError(
          error,
          'No se pudo cancelar la cita.'
        );
        this.cancelandoCitaId = null;
      }
    });
  }

  unirseATeleconsulta(cita: CitaPaciente): void {
    if (cita.esTelemedicina && cita.enlaceReunion) {
      window.open(cita.enlaceReunion, '_blank', 'noopener,noreferrer');
    }
  }

  puedeCancelar(cita: CitaPaciente): boolean {
    return cita.estado !== 'CANCELADA' && cita.estado !== 'COMPLETADA';
  }

  nombreMedico(cita: CitaPaciente): string {
    return cita.nombreMedico || cita.medico?.usuario?.nombreCompleto || 'No disponible';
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

  clasesEstado(estado: string): string {
    const clases: Record<string, string> = {
      CONFIRMADA: 'bg-emerald-100 text-emerald-800',
      PENDIENTE: 'bg-amber-100 text-amber-800',
      CANCELADA: 'bg-rose-100 text-rose-800',
      COMPLETADA: 'bg-slate-200 text-slate-700'
    };
    return clases[estado] ?? 'bg-slate-100 text-slate-700';
  }

  etiquetaCobertura(tipoCobertura: string): string {
    const etiquetas: Record<string, string> = {
      PARTICULAR: 'Particular',
      SEGURO_PRIVADO: 'Seguro privado',
      EMERGENCIA: 'Emergencia'
    };
    return etiquetas[tipoCobertura] ?? tipoCobertura;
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
