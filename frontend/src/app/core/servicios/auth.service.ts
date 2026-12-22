import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, tap, throwError } from 'rxjs';
import { RespuestaTokens, RolUsuario, UsuarioSesion } from '../modelos/auth.model';

interface RespuestaMensaje {
  mensaje: string;
}

@Injectable({
  providedIn: 'root'
})
export class ServicioAutenticacion {
  private readonly urlBase = 'http://localhost:8080/api/v1/autenticacion';
  private readonly claveTokenAcceso = 'tokenAcceso';
  private readonly claveTokenRefresco = 'tokenRefresco';

  constructor(private readonly http: HttpClient) {}

  login(correo: string, contrasena: string): Observable<RespuestaTokens> {
    return this.http
      .post<RespuestaTokens>(`${this.urlBase}/login`, { correo, contrasena })
      .pipe(tap((tokens) => this.guardarTokens(tokens)));
  }

  registrar(
    nombreCompleto: string,
    correo: string,
    contrasena: string
  ): Observable<RespuestaTokens> {
    return this.http
      .post<RespuestaTokens>(`${this.urlBase}/registrar`, {
        nombreCompleto,
        correo,
        contrasena
      })
      .pipe(tap((tokens) => this.guardarTokens(tokens)));
  }

  refrescarToken(): Observable<RespuestaTokens> {
    const tokenRefresco = localStorage.getItem(this.claveTokenRefresco);
    if (!tokenRefresco) {
      return throwError(() => new Error('No hay un token de refresco disponible.'));
    }

    return this.http
      .post<RespuestaTokens>(`${this.urlBase}/refrescar`, { tokenRefresco })
      .pipe(tap((tokens) => this.guardarTokens(tokens)));
  }

  revocarTokens(): Observable<RespuestaMensaje> {
    const tokenRefresco = localStorage.getItem(this.claveTokenRefresco);

    return this.http
      .post<RespuestaMensaje>(
        `${this.urlBase}/revocar`,
        tokenRefresco ? { tokenRefresco } : null,
        { headers: this.obtenerEncabezadosAutenticacion() }
      )
      .pipe(tap(() => this.limpiarTokens()));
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
      { contrasenaActual, nuevaContrasena },
      { headers: this.obtenerEncabezadosAutenticacion() }
    );
  }

  decodificarPayload(token: string): UsuarioSesion | null {
    try {
      const segmentoPayload = token.split('.')[1];
      if (!segmentoPayload) {
        return null;
      }

      const base64 = segmentoPayload.replace(/-/g, '+').replace(/_/g, '/');
      const binario = atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, '='));
      const bytes = Uint8Array.from(binario, (caracter) => caracter.charCodeAt(0));
      const payload: unknown = JSON.parse(new TextDecoder().decode(bytes));

      if (typeof payload !== 'object' || payload === null) {
        return null;
      }

      const datos = payload as Record<string, unknown>;
      const id = datos['usuarioId'];
      const correo = datos['sub'];
      const rol = datos['rol'];

      if (typeof id !== 'string' || typeof correo !== 'string' || !this.esRolUsuario(rol)) {
        return null;
      }

      return { id, correo, rol };
    } catch {
      return null;
    }
  }

  obtenerRolActual(): RolUsuario | null {
    const tokenAcceso = this.obtenerTokenAcceso();
    return tokenAcceso ? this.decodificarPayload(tokenAcceso)?.rol ?? null : null;
  }

  obtenerTokenAcceso(): string | null {
    return localStorage.getItem(this.claveTokenAcceso);
  }

  limpiarTokens(): void {
    localStorage.removeItem(this.claveTokenAcceso);
    localStorage.removeItem(this.claveTokenRefresco);
  }

  private guardarTokens(tokens: RespuestaTokens): void {
    localStorage.setItem(this.claveTokenAcceso, tokens.tokenAcceso);
    localStorage.setItem(this.claveTokenRefresco, tokens.tokenRefresco);
  }

  private obtenerEncabezadosAutenticacion(): HttpHeaders | undefined {
    const tokenAcceso = this.obtenerTokenAcceso();
    return tokenAcceso ? new HttpHeaders({ Authorization: `Bearer ${tokenAcceso}` }) : undefined;
  }

  private esRolUsuario(rol: unknown): rol is RolUsuario {
    return rol === 'ADMINISTRADOR' || rol === 'MEDICO' || rol === 'PACIENTE';
  }
}
