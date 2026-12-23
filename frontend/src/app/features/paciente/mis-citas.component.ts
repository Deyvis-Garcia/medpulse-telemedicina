import { HttpErrorResponse } from '@angular/common/http';
import { NgClass } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CitaPaciente } from '../../core/modelos/citas.model';
import { ServicioCitas } from '../../core/servicios/citas.service';

@Component({
  selector: 'app-mis-citas',
  standalone: true,
  imports: [NgClass, RouterLink],
  template: `
    <main class="min-h-screen bg-slate-50 px-4 py-10 sm:px-6">
      <section class="mx-auto max-w-4xl">
        <header class="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p class="text-sm font-semibold uppercase tracking-wide text-blue-700">MedPulse</p>
            <h1 class="mt-2 text-3xl font-bold tracking-tight text-slate-900">Mis citas</h1>
            <p class="mt-2 text-slate-600">Consulta tus próximas y anteriores atenciones.</p>
          </div>
          <a routerLink="/paciente/medicos"
            class="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-100">
            Reservar una cita
          </a>
        </header>

        @if (error) {
          <p role="alert" class="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
            {{ error }}
          </p>
        }

        @if (cargando) {
          <p class="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-600">
            Cargando tus citas...
          </p>
        } @else if (citas.length === 0) {
          <section class="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
            <h2 class="text-lg font-semibold text-slate-900">Aún no tienes citas</h2>
            <p class="mt-2 text-sm text-slate-600">Cuando reserves una cita, aparecerá aquí.</p>
          </section>
        } @else {
          <div class="space-y-4">
            @for (cita of citas; track cita.id) {
              <article class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
                <div class="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p class="text-sm text-slate-500">Cita del {{ cita.fechaCita }}</p>
                    <h2 class="mt-1 text-lg font-semibold text-slate-900">
                      {{ cita.horaInicio.slice(0, 5) }} – {{ cita.horaFin.slice(0, 5) }}
                    </h2>
                    <p class="mt-1 text-sm text-slate-600">Médico: {{ cita.medicoId }}</p>
                  </div>
                  <span class="rounded-full px-3 py-1 text-xs font-semibold"
                    [ngClass]="clasesEstado(cita.estado)">
                    {{ etiquetaEstado(cita.estado) }}
                  </span>
                </div>

                <dl class="mt-4 grid gap-3 border-t border-slate-100 pt-4 text-sm sm:grid-cols-3">
                  <div>
                    <dt class="text-slate-500">Modalidad</dt>
                    <dd class="mt-1 font-medium text-slate-800">
                      {{ cita.esTelemedicina ? 'Telemedicina' : 'Presencial' }}
                    </dd>
                  </div>
                  <div>
                    <dt class="text-slate-500">Cobertura</dt>
                    <dd class="mt-1 font-medium text-slate-800">{{ etiquetaCobertura(cita.tipoCobertura) }}</dd>
                  </div>
                  <div>
                    <dt class="text-slate-500">Precio final</dt>
                    <dd class="mt-1 font-medium text-slate-800">{{ cita.precioFinal }}</dd>
                  </div>
                </dl>

                <div class="mt-5 flex flex-wrap gap-3">
                  @if (cita.esTelemedicina) {
                    <button type="button" (click)="unirseATeleconsulta(cita)"
                      [disabled]="!cita.enlaceReunion"
                      class="rounded-xl bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:bg-slate-300">
                      Unirse a Teleconsulta
                    </button>
                  }
                  @if (puedeCancelar(cita)) {
                    <button type="button" (click)="cancelarCita(cita)"
                      [disabled]="cancelandoCitaId === cita.id"
                      class="rounded-xl border border-rose-300 bg-white px-4 py-2.5 text-sm font-semibold text-rose-700 transition hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-60">
                      {{ cancelandoCitaId === cita.id ? 'Cancelando...' : 'Cancelar Cita' }}
                    </button>
                  }
                </div>
                @if (erroresCancelacion[cita.id]) {
                  <p role="alert" class="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
                    {{ erroresCancelacion[cita.id] }}
                  </p>
                }
              </article>
            }
          </div>
        }
      </section>
    </main>
  `
})
export class MisCitasComponent implements OnInit {
  private readonly servicioCitas = inject(ServicioCitas);

  citas: CitaPaciente[] = [];
  erroresCancelacion: Record<string, string> = {};
  cargando = false;
  cancelandoCitaId: string | null = null;
  error: string | null = null;

  ngOnInit(): void {
    this.cargarCitas();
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
