import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { ServicioAutenticacion } from '../../core/servicios/auth.service';

@Component({
  selector: 'app-recuperar-contrasena',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './recuperar-contrasena.component.html'
})
export class RecuperarContrasenaComponent {
  private readonly servicioAutenticacion = inject(ServicioAutenticacion);
  private readonly router = inject(Router);

  readonly formularioCorreo = new FormGroup({
    correo: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.email]
    })
  });

  readonly formularioRestablecimiento = new FormGroup({
    token: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required]
    }),
    nuevaContrasena: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required]
    })
  });

  paso: 1 | 2 = 1;
  enviando = false;
  mensajeBackend: string | null = null;
  mensajeError: string | null = null;

  solicitarRestablecimiento(): void {
    this.mensajeError = null;

    if (this.formularioCorreo.invalid) {
      this.formularioCorreo.markAllAsTouched();
      return;
    }

    this.enviando = true;
    const { correo } = this.formularioCorreo.getRawValue();

    this.servicioAutenticacion.olvideContrasena(correo).subscribe({
      next: (respuesta) => {
        this.mensajeBackend = respuesta.mensaje;
        this.paso = 2;
        this.enviando = false;
      },
      error: (error: unknown) => {
        this.enviando = false;
        this.mensajeError = this.obtenerMensajeError(
          error,
          'No se pudo procesar la solicitud. Inténtalo de nuevo.'
        );
      }
    });
  }

  restablecerContrasena(): void {
    this.mensajeError = null;

    if (this.formularioRestablecimiento.invalid) {
      this.formularioRestablecimiento.markAllAsTouched();
      return;
    }

    this.enviando = true;
    const { token, nuevaContrasena } = this.formularioRestablecimiento.getRawValue();

    this.servicioAutenticacion.restablecerContrasena(token, nuevaContrasena).subscribe({
      next: () => {
        this.enviando = false;
        void this.router.navigateByUrl('/login').catch(() => {
          this.mensajeError = 'La contraseña se actualizó, pero no se pudo abrir el inicio de sesión.';
        });
      },
      error: (error: unknown) => {
        this.enviando = false;
        this.mensajeError = this.obtenerMensajeError(
          error,
          'No se pudo restablecer la contraseña. Verifica el token e inténtalo de nuevo.'
        );
      }
    });
  }

  volverAlCorreo(): void {
    this.paso = 1;
    this.mensajeBackend = null;
    this.mensajeError = null;
    this.formularioRestablecimiento.reset();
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
