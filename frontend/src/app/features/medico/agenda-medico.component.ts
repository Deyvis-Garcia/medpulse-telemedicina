import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ServicioAutenticacion } from '../../core/servicios/auth.service';
import { ServicioCitas } from '../../core/servicios/citas.service';

@Component({
  selector: 'app-agenda-medico',
  standalone: true,
  imports: [ReactiveFormsModule],
  template: `
    <main class="min-h-screen bg-slate-50 px-4 py-10 sm:px-6">
      <section class="mx-auto max-w-4xl">
        <header class="mb-8">
          <p class="text-sm font-semibold uppercase tracking-wide text-blue-700">MedPulse</p>
          <h1 class="mt-2 text-3xl font-bold tracking-tight text-slate-900">Agenda médica</h1>
          <p class="mt-2 text-slate-600">Administra tu acceso y registra el resultado de una consulta.</p>
        </header>

        <div class="grid gap-6 lg:grid-cols-2">
          <section class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <h2 class="text-xl font-semibold text-slate-900">Cambiar contraseña temporal</h2>
            <p class="mt-1 text-sm text-slate-600">
              Ingresa tu contraseña actual y define una nueva para tu cuenta.
            </p>

            @if (errorContrasena) {
              <p role="alert" class="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
                {{ errorContrasena }}
              </p>
            }
            @if (exitoContrasena) {
              <p role="status" class="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
                {{ exitoContrasena }}
              </p>
            }

            <form class="mt-5 space-y-4" [formGroup]="formularioContrasena" (ngSubmit)="cambiarContrasena()">
              <div>
                <label for="contrasena-actual" class="mb-1.5 block text-sm font-medium text-slate-700">
                  Contraseña actual
                </label>
                <input id="contrasena-actual" type="password" formControlName="contrasenaActual"
                  autocomplete="current-password"
                  class="w-full rounded-xl border border-slate-300 px-3.5 py-3 text-sm outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-100">
              </div>
              <div>
                <label for="nueva-contrasena" class="mb-1.5 block text-sm font-medium text-slate-700">
                  Nueva contraseña
                </label>
                <input id="nueva-contrasena" type="password" formControlName="nuevaContrasena"
                  autocomplete="new-password"
                  class="w-full rounded-xl border border-slate-300 px-3.5 py-3 text-sm outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-100">
              </div>
              <button type="submit" [disabled]="actualizandoContrasena"
                class="w-full rounded-xl bg-blue-700 px-4 py-3 text-sm font-semibold text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:bg-slate-300">
                {{ actualizandoContrasena ? 'Actualizando...' : 'Cambiar contraseña' }}
              </button>
            </form>
          </section>

          <section class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <h2 class="text-xl font-semibold text-slate-900">Completar consulta</h2>
            <p class="mt-1 text-sm text-slate-600">
              Registra el diagnóstico y la receta asociados a la cita.
            </p>

            @if (errorConsulta) {
              <p role="alert" class="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
                {{ errorConsulta }}
              </p>
            }
            @if (exitoConsulta) {
              <p role="status" class="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
                {{ exitoConsulta }}
              </p>
            }

            <form class="mt-5 space-y-4" [formGroup]="formularioConsulta" (ngSubmit)="completarConsulta()">
              <div>
                <label for="cita-id" class="mb-1.5 block text-sm font-medium text-slate-700">
                  Identificador de la cita
                </label>
                <input id="cita-id" type="text" formControlName="citaId"
                  placeholder="UUID de la cita"
                  class="w-full rounded-xl border border-slate-300 px-3.5 py-3 text-sm outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-100">
              </div>
              <div>
                <label for="diagnostico" class="mb-1.5 block text-sm font-medium text-slate-700">
                  Diagnóstico
                </label>
                <textarea id="diagnostico" rows="4" formControlName="diagnostico"
                  class="w-full resize-y rounded-xl border border-slate-300 px-3.5 py-3 text-sm outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-100"></textarea>
              </div>
              <div>
                <label for="receta" class="mb-1.5 block text-sm font-medium text-slate-700">
                  Receta o indicaciones
                </label>
                <textarea id="receta" rows="4" formControlName="receta"
                  class="w-full resize-y rounded-xl border border-slate-300 px-3.5 py-3 text-sm outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-100"></textarea>
              </div>
              <button type="submit" [disabled]="guardandoConsulta"
                class="w-full rounded-xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:bg-slate-300">
                {{ guardandoConsulta ? 'Guardando...' : 'Completar consulta' }}
              </button>
            </form>
          </section>
        </div>
      </section>
    </main>
  `
})
export class AgendaMedicoComponent {
  private readonly servicioAutenticacion = inject(ServicioAutenticacion);
  private readonly servicioCitas = inject(ServicioCitas);

  readonly formularioContrasena = new FormGroup({
    contrasenaActual: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required]
    }),
    nuevaContrasena: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required]
    })
  });

  readonly formularioConsulta = new FormGroup({
    citaId: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required]
    }),
    diagnostico: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required]
    }),
    receta: new FormControl('', { nonNullable: true })
  });

  actualizandoContrasena = false;
  guardandoConsulta = false;
  errorContrasena: string | null = null;
  exitoContrasena: string | null = null;
  errorConsulta: string | null = null;
  exitoConsulta: string | null = null;

  cambiarContrasena(): void {
    this.errorContrasena = null;
    this.exitoContrasena = null;
    if (this.formularioContrasena.invalid) {
      this.formularioContrasena.markAllAsTouched();
      return;
    }

    this.actualizandoContrasena = true;
    const { contrasenaActual, nuevaContrasena } =
      this.formularioContrasena.getRawValue();
    this.servicioAutenticacion
      .cambiarContrasena(contrasenaActual, nuevaContrasena)
      .subscribe({
        next: (respuesta) => {
          this.exitoContrasena = respuesta.mensaje;
          this.formularioContrasena.reset();
          this.actualizandoContrasena = false;
        },
        error: (error: unknown) => {
          this.errorContrasena = this.obtenerMensajeError(
            error,
            'No se pudo actualizar la contraseña.'
          );
          this.actualizandoContrasena = false;
        }
      });
  }

  completarConsulta(): void {
    this.errorConsulta = null;
    this.exitoConsulta = null;
    if (this.formularioConsulta.invalid) {
      this.formularioConsulta.markAllAsTouched();
      return;
    }

    this.guardandoConsulta = true;
    const { citaId, diagnostico, receta } = this.formularioConsulta.getRawValue();
    this.servicioCitas
      .completarConsulta(citaId, { diagnostico, receta })
      .subscribe({
        next: () => {
          this.exitoConsulta = 'La consulta se completó correctamente.';
          this.formularioConsulta.reset();
          this.guardandoConsulta = false;
        },
        error: (error: unknown) => {
          this.errorConsulta = this.obtenerMensajeError(
            error,
            'No se pudo completar la consulta.'
          );
          this.guardandoConsulta = false;
        }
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
