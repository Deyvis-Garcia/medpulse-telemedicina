import { TestBed } from '@angular/core/testing';
import {ActivatedRouteSnapshot,Router,RouterStateSnapshot,UrlTree,provideRouter} from '@angular/router';
import { RolUsuario } from '../modelos/auth.model';
import { ServicioAutenticacion } from '../servicios/auth.service';
import { rolGuard } from './rol.guard';

describe('rolGuard', () => {
  let rolActual: RolUsuario | null;
  let router: Router;

  beforeEach(() => {
    rolActual = null;
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        {
          provide: ServicioAutenticacion,
          useValue: { obtenerRolActual: () => rolActual }
        }
      ]
    });
    router = TestBed.inject(Router);
  });

  function evaluarGuard(roles: RolUsuario[]): boolean | UrlTree {
    return TestBed.runInInjectionContext(() =>
      rolGuard(
        { data: { roles } } as unknown as ActivatedRouteSnapshot,
        { url: '/ruta-protegida' } as RouterStateSnapshot
      )
    ) as boolean | UrlTree;
  }

  it('redirige al login cuando no existe una sesión con rol válido', () => {
    const resultado = evaluarGuard(['ADMINISTRADOR']);

    expect(resultado instanceof UrlTree).toBeTrue();
    expect(router.serializeUrl(resultado as UrlTree)).toBe('/login');
  });

  it('permite el acceso cuando el rol está permitido', () => {
    rolActual = 'MEDICO';

    expect(evaluarGuard(['MEDICO', 'ADMINISTRADOR'])).toBeTrue();
  });

  it('redirige a la ruta principal del usuario cuando su rol no está permitido', () => {
    rolActual = 'PACIENTE';

    const resultado = evaluarGuard(['MEDICO']);

    expect(resultado instanceof UrlTree).toBeTrue();
    expect(router.serializeUrl(resultado as UrlTree)).toBe('/paciente/mis-citas');
  });
});
