import {HttpErrorResponse,HttpInterceptorFn} from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import {Observable,catchError,finalize,shareReplay,switchMap,throwError} from 'rxjs';
import { RespuestaAutenticacion } from '../modelos/auth.model';
import { ServicioAutenticacion } from '../servicios/auth.service';

const RUTAS_SIN_AUTENTICACION = [
  '/autenticacion/login',
  '/autenticacion/registrar',
  '/autenticacion/olvide-contrasena',
  '/autenticacion/restablecer-contrasena'
];
const URL_ORIGEN_API = 'http://localhost:8080';

let refrescoEnCurso$: Observable<RespuestaAutenticacion> | null = null;

export const authInterceptor: HttpInterceptorFn = (solicitud, siguiente) => {
  const servicioAutenticacion = inject(ServicioAutenticacion);
  const router = inject(Router);
  const urlSolicitud = new URL(solicitud.url, URL_ORIGEN_API);
  const ruta = urlSolicitud.pathname;
  const esApi = urlSolicitud.origin === URL_ORIGEN_API &&
    (ruta === '/api/v1' || ruta.startsWith('/api/v1/'));
  const solicitudAutorizada = esApi
    ? solicitud.clone({ withCredentials: true })
    : solicitud;
  const estaExenta = RUTAS_SIN_AUTENTICACION.some((rutaExenta) => ruta.endsWith(rutaExenta));
  const esRutaRefresco = ruta.endsWith('/autenticacion/refrescar');
  const esRutaSesion = ruta.endsWith('/autenticacion/me');
  const requiereAutenticacion = esApi && !estaExenta;
  const puedeRefrescar = requiereAutenticacion && !esRutaRefresco && !esRutaSesion;

  return siguiente(solicitudAutorizada).pipe(
    catchError((error: unknown) => {
      if (!(error instanceof HttpErrorResponse) || error.status !== 401 || !puedeRefrescar) {
        return throwError(() => error);
      }

      return obtenerRefrescoCompartido(servicioAutenticacion, router).pipe(
        switchMap(() => siguiente(solicitudAutorizada))
      );
    })
  );
};

function obtenerRefrescoCompartido(
  servicioAutenticacion: ServicioAutenticacion,
  router: Router
): Observable<RespuestaAutenticacion> {
  if (!refrescoEnCurso$) {
    refrescoEnCurso$ = servicioAutenticacion.refrescarToken().pipe(
      catchError((error: unknown) => {
        servicioAutenticacion.limpiarPerfil();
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
