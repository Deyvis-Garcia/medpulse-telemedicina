import { HttpErrorResponse } from '@angular/common/http';
import { Component, EventEmitter, Input, Output, inject } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ServicioAutenticacion } from '../../core/servicios/auth.service';

@Component({
  selector: 'app-modal-cambiar-contrasena',
  standalone: true,
  imports: [ReactiveFormsModule],
  templateUrl: './modal-cambiar-contrasena.component.html'
})
export class ModalCambiarContrasenaComponent {
  private readonly servicioAutenticacion = inject(ServicioAutenticacion);

  @Input() abierto = false;
  @Output() readonly solicitudCierre = new EventEmitter<void>();

  readonly formulario = new FormGroup({
    contrasenaActual: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required]
    }),
    nuevaContrasena: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required]
    })
  });

  actualizando = false;
  error: string | null = null;
  mensajeExito: string | null = null;

  solicitarCierre(): void {
    if (this.actualizando) {
      return;
    }
    this.formulario.reset();
    this.error = null;
    this.mensajeExito = null;
    this.solicitudCierre.emit();
  }

  cambiarContrasena(): void {
    this.error = null;
    this.mensajeExito = null;
    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      return;
    }

    this.actualizando = true;
    const { contrasenaActual, nuevaContrasena } = this.formulario.getRawValue();
    this.servicioAutenticacion.cambiarContrasena(contrasenaActual, nuevaContrasena).subscribe({
      next: (respuesta) => {
        this.mensajeExito = respuesta.mensaje;
        this.formulario.reset();
        this.actualizando = false;
      },
      error: (error: unknown) => {
        this.error = this.obtenerMensajeError(error);
        this.actualizando = false;
      }
    });
  }

  private obtenerMensajeError(error: unknown): string {
    if (!(error instanceof HttpErrorResponse)) {
      return 'No se pudo actualizar la contraseña.';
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

    return 'No se pudo actualizar la contraseña.';
  }
}
