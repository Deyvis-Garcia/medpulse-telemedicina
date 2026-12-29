import { HttpClient } from '@angular/common/http';
import { Injectable, signal } from '@angular/core';
import { Observable, catchError, map, of, switchMap, tap, throwError, timeout } from 'rxjs';
import {
  RespuestaAutenticacion,
  ResumenSesionActual,
  RolUsuario,
  UsuarioSesion
} from '../modelos/auth.model';

interface RespuestaMensaje {
  mensaje: string;
}

@Injectable({
  providedIn: 'root'
})
export class ServicioAutenticacion {
  private readonly urlBase = 'http://localhost:8080/api/v1/autenticacion';
  private readonly perfil = signal<UsuarioSesion | null>(null);
  readonly perfilSesion = this.perfil.asReadonly();

  constructor(private readonly http: HttpClient) {}

  login(correo: string, contrasena: string): Observable<RespuestaAutenticacion> {
    return this.http
      .post<RespuestaAutenticacion>(`${this.urlBase}/login`, { correo, contrasena })
      .pipe(
        tap((respuesta) => this.guardarPerfil(respuesta)),
        switchMap((respuesta) =>
          this.consultarPerfil().pipe(
            map(() => respuesta),
            catchError((error: unknown) => {
              this.limpiarPerfil();
              return throwError(() => error);
            })
          )
        )
      );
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
      .pipe(
        tap((respuesta) => this.guardarPerfil(respuesta)),
        switchMap((respuesta) =>
          this.consultarPerfil().pipe(
            map(() => respuesta),
            catchError((error: unknown) => {
              this.limpiarPerfil();
              return throwError(() => error);
            })
          )
        )
      );
  }

  refrescarToken(): Observable<RespuestaAutenticacion> {
    return this.http
      .post<RespuestaAutenticacion>(`${this.urlBase}/refrescar`, null)
      .pipe(tap((respuesta) => this.guardarPerfil(respuesta)));
  }

  verificarSesion(): Observable<void | null> {
    return this.consultarPerfil()
      .pipe(
        map(() => undefined),
        timeout({ first: 5000 }),
        tap({ error: () => this.limpiarPerfil() }),
        catchError(() => of(null))
      );
  }

  revocarTokens(): Observable<RespuestaMensaje> {
    return this.revocarSesion();
  }

  revocarSesion(): Observable<RespuestaMensaje> {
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
    const perfilActual = this.perfil();
    this.perfil.set({
      id: respuesta.usuarioId,
      correo: respuesta.correo,
      rol: respuesta.rol,
      ...(perfilActual?.nombreCompleto
        ? { nombreCompleto: perfilActual.nombreCompleto }
        : {})
    });
  }

  private consultarPerfil(): Observable<ResumenSesionActual> {
    return this.http
      .get<ResumenSesionActual>(`${this.urlBase}/me`, { withCredentials: true })
      .pipe(
        tap((sesion) =>
          this.perfil.set({
            id: sesion.id,
            correo: sesion.correo,
            rol: sesion.rol,
            nombreCompleto: sesion.nombreCompleto
          })
        )
      );
  }
}
