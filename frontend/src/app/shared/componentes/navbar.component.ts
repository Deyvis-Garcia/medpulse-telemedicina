import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { ModalCambiarContrasenaComponent } from './modal-cambiar-contrasena.component';
import { RolUsuario } from '../../core/modelos/auth.model';
import { ServicioAutenticacion } from '../../core/servicios/auth.service';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [ModalCambiarContrasenaComponent],
  templateUrl: './navbar.component.html'
})
export class BarraNavegacionComponent {
  private readonly servicioAutenticacion = inject(ServicioAutenticacion);
  private readonly router = inject(Router);

  readonly perfilSesion = this.servicioAutenticacion.perfilSesion;
  menuAbierto = false;
  mostrarModalContrasena = false;
  cerrandoSesion = false;
  errorSesion: string | null = null;

  alternarMenu(): void {
    this.menuAbierto = !this.menuAbierto;
    this.errorSesion = null;
  }

  abrirCambioContrasena(): void {
    this.menuAbierto = false;
    this.mostrarModalContrasena = true;
  }

  cerrarSesion(): void {
    this.errorSesion = null;
    this.cerrandoSesion = true;
    this.servicioAutenticacion.revocarSesion().subscribe({
      next: () => {
        void this.router.navigateByUrl('/login').then((navegado) => {
          this.cerrandoSesion = false;
          if (!navegado) {
            this.errorSesion = 'La sesión se cerró, pero no se pudo abrir el inicio de sesión.';
            this.menuAbierto = true;
          }
        }).catch(() => {
          this.cerrandoSesion = false;
          this.errorSesion = 'La sesión se cerró, pero no se pudo abrir el inicio de sesión.';
          this.menuAbierto = true;
        });
      },
      error: (error: unknown) => {
        this.cerrandoSesion = false;
        this.errorSesion = this.obtenerMensajeError(error);
      }
    });
  }

  obtenerIniciales(nombreCompleto: string): string {
    const palabras = nombreCompleto.trim().split(/\s+/).filter(Boolean);
    if (palabras.length > 1) {
      return `${palabras[0][0]}${palabras[palabras.length - 1][0]}`.toLocaleUpperCase();
    }
    return (palabras[0] ?? '?').slice(0, 2).toLocaleUpperCase();
  }

  etiquetaRol(rol: RolUsuario): string {
    const etiquetas: Record<RolUsuario, string> = {
      ADMINISTRADOR: 'Administrador',
      MEDICO: 'Médico',
      PACIENTE: 'Paciente'
    };
    return etiquetas[rol];
  }

  private obtenerMensajeError(error: unknown): string {
    if (!(error instanceof HttpErrorResponse)) {
      return 'No se pudo cerrar la sesión.';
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

    return 'No se pudo cerrar la sesión.';
  }
}
