package com.medpulse.infraestructura.adaptador.entrada.web;

import com.medpulse.infraestructura.adaptador.salida.persistencia.entidad.HorarioMedicoEntidadJpa;
import com.medpulse.dominio.modelo.EstadoCita;
import com.medpulse.infraestructura.adaptador.salida.persistencia.repositorio.SpringDataCitaRepositorio;
import com.medpulse.infraestructura.adaptador.salida.persistencia.repositorio.SpringDataEspecialidadRepositorio;
import com.medpulse.infraestructura.adaptador.salida.persistencia.repositorio.SpringDataHorarioMedicoRepositorio;
import com.medpulse.infraestructura.adaptador.salida.persistencia.repositorio.SpringDataMedicoRepositorio;
import org.junit.jupiter.api.Test;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.data.redis.core.StringRedisTemplate;

import java.lang.reflect.Method;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class MedicoControladorTest {

    @Test
    void disponibilidadUsaElDiaSemanaISODeLaFecha() throws NoSuchMethodException {
        UUID medicoId = UUID.randomUUID();
        LocalDate lunes = LocalDate.of(2024, 1, 1);
        HorarioMedicoEntidadJpa horario = new HorarioMedicoEntidadJpa();
        horario.setMedicoId(medicoId);
        horario.setDiaSemana(1);
        horario.setHoraInicio(LocalTime.of(9, 0));
        horario.setHoraFin(LocalTime.of(9, 30));
        SpringDataHorarioMedicoRepositorio horarioRepo = mock(SpringDataHorarioMedicoRepositorio.class);
        SpringDataCitaRepositorio citaRepo = mock(SpringDataCitaRepositorio.class);
        when(horarioRepo.findByMedicoIdAndDiaSemana(medicoId, lunes.getDayOfWeek().getValue()))
                .thenReturn(List.of(horario));
        when(citaRepo.findByMedicoIdAndFechaCitaAndEstadoNot(
                medicoId, lunes, EstadoCita.CANCELADA))
                .thenReturn(List.of());
        MedicoControlador controlador = new MedicoControlador(
                mock(SpringDataEspecialidadRepositorio.class),
                mock(SpringDataMedicoRepositorio.class),
                horarioRepo,
                citaRepo,
                mock(StringRedisTemplate.class));

        List<MedicoControlador.BloqueoHorarioDto> bloques =
                controlador.obtenerDisponibilidad(medicoId, lunes).getBody();
        Method metodo = MedicoControlador.class.getMethod(
                "obtenerDisponibilidad", UUID.class, LocalDate.class);

        verify(horarioRepo).findByMedicoIdAndDiaSemana(medicoId, 1);
        assertEquals(1, bloques.size());
        assertEquals(LocalTime.of(9, 0), bloques.get(0).horaInicio());
        assertNotNull(metodo.getParameters()[1].getAnnotation(DateTimeFormat.class));
    }

    @Test
    void disponibilidadOmiteTurnosDeOtroDiaYHorariosInvalidos() {
        UUID medicoId = UUID.randomUUID();
        LocalDate lunes = LocalDate.of(2024, 1, 1);
        HorarioMedicoEntidadJpa otroDia = horario(medicoId, 7, LocalTime.of(9, 0), LocalTime.of(10, 0));
        HorarioMedicoEntidadJpa inicioNulo = horario(medicoId, 1, null, LocalTime.of(10, 0));
        HorarioMedicoEntidadJpa finNulo = horario(medicoId, 1, LocalTime.of(9, 0), null);
        HorarioMedicoEntidadJpa rangoInvalido = horario(
                medicoId, 1, LocalTime.of(10, 0), LocalTime.of(9, 0));
        SpringDataHorarioMedicoRepositorio horarioRepo = mock(SpringDataHorarioMedicoRepositorio.class);
        SpringDataCitaRepositorio citaRepo = mock(SpringDataCitaRepositorio.class);
        when(horarioRepo.findByMedicoIdAndDiaSemana(medicoId, 1))
                .thenReturn(List.of(otroDia, inicioNulo, finNulo, rangoInvalido));
        when(citaRepo.findByMedicoIdAndFechaCitaAndEstadoNot(
                medicoId, lunes, EstadoCita.CANCELADA))
                .thenReturn(List.of());
        MedicoControlador controlador = new MedicoControlador(
                mock(SpringDataEspecialidadRepositorio.class),
                mock(SpringDataMedicoRepositorio.class),
                horarioRepo,
                citaRepo,
                mock(StringRedisTemplate.class));

        assertEquals(0, controlador.obtenerDisponibilidad(medicoId, lunes).getBody().size());
    }

    private HorarioMedicoEntidadJpa horario(
            UUID medicoId,
            int diaSemana,
            LocalTime horaInicio,
            LocalTime horaFin) {
        HorarioMedicoEntidadJpa horario = new HorarioMedicoEntidadJpa();
        horario.setMedicoId(medicoId);
        horario.setDiaSemana(diaSemana);
        horario.setHoraInicio(horaInicio);
        horario.setHoraFin(horaFin);
        return horario;
    }
}
