import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { ServicioAutenticacion } from '../../core/servicios/auth.service';
import { RegistroComponent } from './registro.component';

describe('RegistroComponent', () => {
  it('solo expone los campos de registro para pacientes, sin selector de rol', async () => {
    await TestBed.configureTestingModule({
      imports: [RegistroComponent],
      providers: [
        provideRouter([]),
        {
          provide: ServicioAutenticacion,
          useValue: { registrar: () => of({}) }
        }
      ]
    }).compileComponents();

    const fixture = TestBed.createComponent(RegistroComponent);
    fixture.detectChanges();

    expect(Object.keys(fixture.componentInstance.formulario.controls)).toEqual([
      'nombreCompleto',
      'correo',
      'contrasena'
    ]);
    expect(fixture.nativeElement.querySelector('select')).toBeNull();
  });
});
