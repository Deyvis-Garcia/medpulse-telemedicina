import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { RolUsuario } from '../../core/modelos/auth.model';
import { ServicioAutenticacion } from '../../core/servicios/auth.service';

const RUTAS_POR_ROL: Record<RolUsuario, string> = {
  ADMINISTRADOR: '/admin/panel',
  MEDICO: '/medico/agenda',
  PACIENTE: '/paciente/mis-citas'
};

@Component({
  selector: 'app-iniciar-sesion',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './login.component.html'
})
export class IniciarSesionComponent {
  private readonly servicioAutenticacion = inject(ServicioAutenticacion);
  private readonly router = inject(Router);

  readonly formulario = new FormGroup({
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

  iniciarSesion(): void {
    this.mensajeError = null;

    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      return;
    }

    this.enviando = true;
    const { correo, contrasena } = this.formulario.getRawValue();

    this.servicioAutenticacion.login(correo, contrasena).subscribe({
      next: () => {
        const rol = this.servicioAutenticacion.obtenerRolActual();
        this.enviando = false;

        if (!rol) {
          this.mensajeError = 'No se pudo determinar el rol de la cuenta.';
          return;
        }

        void this.router.navigateByUrl(RUTAS_POR_ROL[rol]).catch(() => {
          this.mensajeError = 'No se pudo abrir la página asignada a tu perfil.';
        });
      },
      error: (error: unknown) => {
        this.enviando = false;
        this.mensajeError = this.obtenerMensajeError(
          error,
          'No se pudo iniciar sesión. Verifica tus datos e inténtalo de nuevo.'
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
