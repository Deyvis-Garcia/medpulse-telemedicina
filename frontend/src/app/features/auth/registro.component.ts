import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { ServicioAutenticacion } from '../../core/servicios/auth.service';

@Component({
  selector: 'app-registro',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './registro.component.html'
})
export class RegistroComponent {
  private readonly servicioAutenticacion = inject(ServicioAutenticacion);
  private readonly router = inject(Router);

  readonly formulario = new FormGroup({
    nombreCompleto: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required]
    }),
    correo: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.email]
    }),
    contrasena: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required]
    })
  });

  enviando = false;
  mensajeError: string | null = null;

  registrarUsuario(): void {
    this.mensajeError = null;

    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      return;
    }

    this.enviando = true;
    const { nombreCompleto, correo, contrasena } = this.formulario.getRawValue();

    this.servicioAutenticacion.registrar(nombreCompleto, correo, contrasena).subscribe({
      next: () => {
        this.enviando = false;
        void this.router.navigateByUrl('/paciente/mis-citas').catch(() => {
          this.mensajeError = 'Tu cuenta se creó, pero no se pudo abrir la página de pacientes.';
        });
      },
      error: (error: unknown) => {
        this.enviando = false;
        this.mensajeError = this.obtenerMensajeError(
          error,
          'No se pudo crear la cuenta. Revisa tus datos e inténtalo de nuevo.'
        );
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
