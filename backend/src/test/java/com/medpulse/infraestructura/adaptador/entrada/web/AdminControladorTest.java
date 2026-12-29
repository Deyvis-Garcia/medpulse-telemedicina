package com.medpulse.infraestructura.adaptador.entrada.web;

import com.medpulse.dominio.excepcion.ReglaNegocioExcepcion;
import com.medpulse.infraestructura.adaptador.salida.persistencia.entidad.EspecialidadEntidadJpa;
import com.medpulse.infraestructura.adaptador.salida.persistencia.entidad.HorarioMedicoEntidadJpa;
import com.medpulse.infraestructura.adaptador.salida.persistencia.entidad.MedicoEntidadJpa;
import com.medpulse.infraestructura.adaptador.salida.persistencia.repositorio.SpringDataEspecialidadRepositorio;
import com.medpulse.infraestructura.adaptador.salida.persistencia.repositorio.SpringDataHorarioMedicoRepositorio;
import com.medpulse.infraestructura.adaptador.salida.persistencia.repositorio.SpringDataMedicoRepositorio;
import com.medpulse.infraestructura.adaptador.salida.persistencia.repositorio.SpringDataUsuarioRepositorio;
import org.junit.jupiter.api.Test;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.time.LocalTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class AdminControladorTest {

    @Test
    void eliminarEspecialidadRechazaEspecialidadesConMedicosAsignados() {
        SpringDataEspecialidadRepositorio especialidadRepo = mock(SpringDataEspecialidadRepositorio.class);
        SpringDataMedicoRepositorio medicoRepo = mock(SpringDataMedicoRepositorio.class);
        EspecialidadEntidadJpa especialidad = new EspecialidadEntidadJpa();
        especialidad.setId(5);
        when(especialidadRepo.findById(5)).thenReturn(Optional.of(especialidad));
        when(medicoRepo.existsByEspecialidad_Id(5)).thenReturn(true);
        AdminControlador controlador = controlador(especialidadRepo, medicoRepo, mock(SpringDataHorarioMedicoRepositorio.class));

        ReglaNegocioExcepcion error = assertThrows(ReglaNegocioExcepcion.class,
                () -> controlador.eliminarEspecialidad(5));

        assertEquals("No se puede eliminar una especialidad con médicos asignados.", error.getMessage());
        verify(especialidadRepo, never()).delete(especialidad);
    }

    @Test
    void listarHorariosMedicoSolicitaLosTurnosOrdenadosYDevuelveSusCampos() {
        UUID medicoId = UUID.randomUUID();
        UUID horarioId = UUID.randomUUID();
        SpringDataMedicoRepositorio medicoRepo = mock(SpringDataMedicoRepositorio.class);
        SpringDataHorarioMedicoRepositorio horarioRepo = mock(SpringDataHorarioMedicoRepositorio.class);
        HorarioMedicoEntidadJpa horario = new HorarioMedicoEntidadJpa();
        horario.setId(horarioId);
        horario.setMedicoId(medicoId);
        horario.setDiaSemana(1);
        horario.setHoraInicio(LocalTime.of(9, 0));
        horario.setHoraFin(LocalTime.of(12, 0));
        when(medicoRepo.findById(medicoId)).thenReturn(Optional.of(new MedicoEntidadJpa()));
        when(horarioRepo.findByMedicoIdOrderByDiaSemanaAscHoraInicioAsc(medicoId))
                .thenReturn(List.of(horario));
        AdminControlador controlador = controlador(
                mock(SpringDataEspecialidadRepositorio.class), medicoRepo, horarioRepo);

        AdminControlador.ResumenHorarioDto resultado =
                controlador.listarHorariosMedico(medicoId).getBody().get(0);

        verify(horarioRepo).findByMedicoIdOrderByDiaSemanaAscHoraInicioAsc(medicoId);
        assertEquals(horarioId, resultado.id());
        assertEquals(medicoId, resultado.medicoId());
        assertEquals(1, resultado.diaSemana());
        assertEquals(LocalTime.of(9, 0), resultado.horaInicio());
        assertEquals(LocalTime.of(12, 0), resultado.horaFin());
    }

    @Test
    void actualizarHorarioRechazaHoraFinQueNoSeaPosterior() {
        SpringDataHorarioMedicoRepositorio horarioRepo = mock(SpringDataHorarioMedicoRepositorio.class);
        AdminControlador controlador = controlador(
                mock(SpringDataEspecialidadRepositorio.class),
                mock(SpringDataMedicoRepositorio.class),
                horarioRepo);

        assertThrows(ReglaNegocioExcepcion.class, () -> controlador.actualizarHorario(
                UUID.randomUUID(),
                new AdminControlador.SolicitudActualizarHorario(
                        1, LocalTime.of(10, 0), LocalTime.of(10, 0))));

        verify(horarioRepo, never()).findById(org.mockito.ArgumentMatchers.any());
    }

    private AdminControlador controlador(
            SpringDataEspecialidadRepositorio especialidadRepo,
            SpringDataMedicoRepositorio medicoRepo,
            SpringDataHorarioMedicoRepositorio horarioRepo) {
        return new AdminControlador(
                mock(SpringDataUsuarioRepositorio.class),
                medicoRepo,
                especialidadRepo,
                horarioRepo,
                mock(PasswordEncoder.class));
    }
}
