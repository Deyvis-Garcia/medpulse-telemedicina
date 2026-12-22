import {HttpErrorResponse,HttpInterceptorFn} from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import {Observable,catchError,finalize,map,shareReplay,switchMap,throwError} from 'rxjs';
import { ServicioAutenticacion } from '../servicios/auth.service';

const RUTAS_SIN_AUTENTICACION = [
  '/autenticacion/login',
  '/autenticacion/registrar',
  '/autenticacion/olvide-contrasena',
  '/autenticacion/restablecer-contrasena'
];

let refrescoEnCurso$: Observable<string> | null = null;

export const authInterceptor: HttpInterceptorFn = (solicitud, siguiente) => {
  const servicioAutenticacion = inject(ServicioAutenticacion);
  const router = inject(Router);
  const ruta = new URL(solicitud.url, 'http://localhost').pathname;
  const esApi = ruta.includes('/api/v1/');
  const estaExenta = RUTAS_SIN_AUTENTICACION.some((rutaExenta) => ruta.endsWith(rutaExenta));
  const esRutaRefresco = ruta.endsWith('/autenticacion/refrescar');
  const requiereAutenticacion = esApi && !estaExenta;
  const puedeRefrescar = requiereAutenticacion && !esRutaRefresco;
  const tokenAcceso = servicioAutenticacion.obtenerTokenAcceso();
  const solicitudAutorizada =
    requiereAutenticacion && tokenAcceso
      ? solicitud.clone({ setHeaders: { Authorization: `Bearer ${tokenAcceso}` } })
      : solicitud;

  return siguiente(solicitudAutorizada).pipe(
    catchError((error: unknown) => {
      if (!(error instanceof HttpErrorResponse) || error.status !== 401 || !puedeRefrescar) {
        return throwError(() => error);
      }

      return obtenerRefrescoCompartido(servicioAutenticacion, router).pipe(
        switchMap((nuevoTokenAcceso) =>
          siguiente(
            solicitud.clone({
              setHeaders: { Authorization: `Bearer ${nuevoTokenAcceso}` }
            })
          )
        )
      );
    })
  );
};

function obtenerRefrescoCompartido(
  servicioAutenticacion: ServicioAutenticacion,
  router: Router
): Observable<string> {
  if (!refrescoEnCurso$) {
    refrescoEnCurso$ = servicioAutenticacion.refrescarToken().pipe(
      map((tokens) => tokens.tokenAcceso),
      catchError((error: unknown) => {
        servicioAutenticacion.limpiarTokens();
        void router.navigateByUrl('/login');
        return throwError(() => error);
      }),
      finalize(() => {
        refrescoEnCurso$ = null;
      }),
      shareReplay({ bufferSize: 1, refCount: false })
    );
  }

  return refrescoEnCurso$;
}
