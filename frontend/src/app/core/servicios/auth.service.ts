import { HttpClient } from '@angular/common/http';
import { Injectable, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { RespuestaAutenticacion, RolUsuario, UsuarioSesion } from '../modelos/auth.model';

interface RespuestaMensaje {
  mensaje: string;
}

@Injectable({
  providedIn: 'root'
})
export class ServicioAutenticacion {
  private readonly urlBase = 'http://localhost:8080/api/v1/autenticacion';
  private readonly perfil = signal<UsuarioSesion | null>(null);

  constructor(private readonly http: HttpClient) {}

  login(correo: string, contrasena: string): Observable<RespuestaAutenticacion> {
    return this.http
      .post<RespuestaAutenticacion>(`${this.urlBase}/login`, { correo, contrasena })
      .pipe(tap((respuesta) => this.guardarPerfil(respuesta)));
  }

  registrar(
    nombreCompleto: string,
    correo: string,
    contrasena: string
  ): Observable<RespuestaAutenticacion> {
    return this.http
      .post<RespuestaAutenticacion>(`${this.urlBase}/registrar`, {
        nombreCompleto,
        correo,
        contrasena
      })
      .pipe(tap((respuesta) => this.guardarPerfil(respuesta)));
  }

  refrescarToken(): Observable<RespuestaAutenticacion> {
    return this.http
      .post<RespuestaAutenticacion>(`${this.urlBase}/refrescar`, null)
      .pipe(tap((respuesta) => this.guardarPerfil(respuesta)));
  }

  revocarTokens(): Observable<RespuestaMensaje> {
    return this.http
      .post<RespuestaMensaje>(`${this.urlBase}/revocar`, null)
      .pipe(tap(() => this.limpiarPerfil()));
  }

  olvideContrasena(correo: string): Observable<RespuestaMensaje> {
    return this.http.post<RespuestaMensaje>(`${this.urlBase}/olvide-contrasena`, {
      correo
    });
  }

  restablecerContrasena(token: string, nuevaContrasena: string): Observable<RespuestaMensaje> {
    return this.http.post<RespuestaMensaje>(
      `${this.urlBase}/restablecer-contrasena`,
      { token, nuevaContrasena }
    );
  }

  cambiarContrasena(
    contrasenaActual: string,
    nuevaContrasena: string
  ): Observable<RespuestaMensaje> {
    return this.http.patch<RespuestaMensaje>(
      `${this.urlBase}/cambiar-contrasena`,
      { contrasenaActual, nuevaContrasena }
    );
  }

  obtenerPerfilActual(): UsuarioSesion | null {
    return this.perfil();
  }

  obtenerRolActual(): RolUsuario | null {
    return this.perfil()?.rol ?? null;
  }

  limpiarPerfil(): void {
    this.perfil.set(null);
  }

  private guardarPerfil(respuesta: RespuestaAutenticacion): void {
    this.perfil.set({
      id: respuesta.usuarioId,
      correo: respuesta.correo,
      rol: respuesta.rol
    });
  }
}
