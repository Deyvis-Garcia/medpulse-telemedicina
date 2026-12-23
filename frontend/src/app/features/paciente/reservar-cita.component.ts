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
  template: `
    <main class="min-h-screen bg-slate-50 px-4 py-10 sm:px-6">
      <section class="mx-auto max-w-5xl">
        <header class="mb-8">
          <p class="text-sm font-semibold uppercase tracking-wide text-blue-700">MedPulse</p>
          <h1 class="mt-2 text-3xl font-bold tracking-tight text-slate-900">Reserva tu cita</h1>
          <p class="mt-2 text-slate-600">Elige un especialista, horario y modalidad de atención.</p>
        </header>

        @if (error) {
          <p role="alert" class="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
            {{ error }}
          </p>
        }

        @if (reservaConfirmada) {
          <section aria-live="polite" class="mb-6 rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-emerald-900">
            <h2 class="font-semibold">Cita confirmada</h2>
            <p class="mt-1 text-sm">
              {{ reservaConfirmada.fechaCita }} a las {{ reservaConfirmada.horaInicio.slice(0, 5) }}.
              Precio final: <strong>{{ reservaConfirmada.precioFinal }}</strong>
            </p>
          </section>
        }

        <div class="grid gap-6 lg:grid-cols-[1fr_1.2fr]">
          <section class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <h2 class="text-lg font-semibold text-slate-900">1. Selecciona médico y fecha</h2>

            <label for="especialidad" class="mb-2 mt-5 block text-sm font-medium text-slate-700">
              Especialidad
            </label>
            <select id="especialidad" [formControl]="especialidadId" (change)="filtrarMedicos()"
              class="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-3 text-sm outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-100">
              <option value="">Todas las especialidades</option>
              @for (especialidad of especialidades; track especialidad.id) {
                <option [value]="especialidad.id">{{ especialidad.nombre }}</option>
              }
            </select>

            <label for="medico" class="mb-2 mt-4 block text-sm font-medium text-slate-700">Médico</label>
            <select id="medico" [formControl]="medicoId" (change)="cambioMedico()"
              class="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-3 text-sm outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-100">
              <option value="">Selecciona un médico</option>
              @for (medico of medicos; track medico.id) {
                <option [value]="medico.id">{{ medico.nombreCompleto }} · {{ medico.especialidad }}</option>
              }
            </select>
            @if (cargandoMedicos) {
              <p class="mt-2 text-sm text-slate-500">Cargando médicos...</p>
            } @else if (medicos.length === 0) {
              <p class="mt-2 text-sm text-slate-500">No hay médicos para esta especialidad.</p>
            }

            <label for="fecha" class="mb-2 mt-4 block text-sm font-medium text-slate-700">Fecha</label>
            <input id="fecha" type="date" [formControl]="fecha" (change)="cambioFecha()"
              [min]="fechaMinima"
              class="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-3 text-sm outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-100">

            <button type="button" (click)="cargarDisponibilidad()"
              [disabled]="cargandoDisponibilidad || !medicoId.value || fecha.invalid"
              class="mt-4 w-full rounded-xl bg-blue-700 px-4 py-3 text-sm font-semibold text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:bg-slate-300">
              {{ cargandoDisponibilidad ? 'Buscando horarios...' : 'Ver horarios disponibles' }}
            </button>
          </section>

          <section class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <h2 class="text-lg font-semibold text-slate-900">2. Elige un bloque de 30 minutos</h2>
            @if (!disponibilidadCargada) {
              <p class="mt-3 text-sm text-slate-500">Selecciona médico y fecha para cargar los horarios.</p>
            } @else if (bloques.length === 0) {
              <p class="mt-3 rounded-xl bg-slate-50 p-4 text-sm text-slate-600">No hay horarios para esta fecha.</p>
            } @else {
              <div class="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
                @for (bloque of bloques; track bloque.horaInicio) {
                  <button type="button" (click)="seleccionarBloque(bloque)"
                    [disabled]="!bloque.disponible"
                    [attr.aria-pressed]="horaInicio.value === bloque.horaInicio"
                    class="rounded-xl border px-3 py-3 text-sm font-medium transition"
                    [class.border-blue-700]="horaInicio.value === bloque.horaInicio"
                    [class.bg-blue-700]="horaInicio.value === bloque.horaInicio"
                    [class.text-white]="horaInicio.value === bloque.horaInicio"
                    [class.border-emerald-200]="bloque.disponible && horaInicio.value !== bloque.horaInicio"
                    [class.bg-emerald-50]="bloque.disponible && horaInicio.value !== bloque.horaInicio"
                    [class.text-emerald-900]="bloque.disponible && horaInicio.value !== bloque.horaInicio"
                    [class.border-slate-200]="!bloque.disponible"
                    [class.bg-slate-100]="!bloque.disponible"
                    [class.text-slate-400]="!bloque.disponible"
                    [class.cursor-not-allowed]="!bloque.disponible">
                    {{ bloque.horaInicio.slice(0, 5) }} – {{ bloque.horaFin.slice(0, 5) }}
                    <span class="block text-xs">{{ bloque.disponible ? 'Disponible' : 'Ocupado' }}</span>
                  </button>
                }
              </div>
            }

            <fieldset class="mt-6">
              <legend class="text-sm font-semibold text-slate-800">Modalidad</legend>
              <div class="mt-2 grid grid-cols-2 gap-3">
                <label class="flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 p-3 text-sm text-slate-700">
                  <input type="radio" name="modalidad" [value]="true" [formControl]="esTelemedicina">
                  Telemedicina
                </label>
                <label class="flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 p-3 text-sm text-slate-700">
                  <input type="radio" name="modalidad" [value]="false" [formControl]="esTelemedicina">
                  Presencial
                </label>
              </div>
            </fieldset>

            <label for="cobertura" class="mb-2 mt-5 block text-sm font-medium text-slate-700">Cobertura</label>
            <select id="cobertura" [formControl]="tipoCobertura"
              class="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-3 text-sm outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-100">
              <option value="PARTICULAR">Particular</option>
              <option value="SEGURO_PRIVADO">Seguro privado</option>
              <option value="EMERGENCIA">Emergencia</option>
            </select>

            <button type="button" (click)="confirmarReserva()"
              [disabled]="guardando || !medicoId.value || !fecha.value || !horaInicio.value"
              class="mt-5 w-full rounded-xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:bg-slate-300">
              {{ guardando ? 'Confirmando...' : 'Confirmar reserva' }}
            </button>
          </section>
        </div>
      </section>
    </main>
  `
})
export class ReservarCitaComponent implements OnInit {
  private readonly servicioCitas = inject(ServicioCitas);

  readonly especialidadId = new FormControl('', { nonNullable: true });
  readonly medicoId = new FormControl('', { nonNullable: true });
  readonly fecha = new FormControl(this.obtenerFechaLocal(), {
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
  }

  cambioFecha(): void {
    this.limpiarDisponibilidad();
    this.reservaConfirmada = null;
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
    this.servicioCitas.obtenerDisponibilidad(this.medicoId.value, this.fecha.value).subscribe({
      next: (bloques) => {
        this.bloques = bloques;
        this.disponibilidadCargada = true;
        this.cargandoDisponibilidad = false;
      },
      error: (error: unknown) => {
        this.error = this.obtenerMensajeError(error, 'No se pudieron cargar los horarios.');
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
    this.horaInicio.setValue('');
    this.bloques = [];
    this.disponibilidadCargada = false;
  }

  private obtenerFechaLocal(): string {
    const fecha = new Date();
    const desplazamiento = fecha.getTimezoneOffset() * 60000;
    return new Date(fecha.getTime() - desplazamiento).toISOString().slice(0, 10);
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
