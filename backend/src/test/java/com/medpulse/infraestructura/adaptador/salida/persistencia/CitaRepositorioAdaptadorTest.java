package com.medpulse.infraestructura.adaptador.salida.persistencia;

import com.medpulse.dominio.modelo.CitaMedica;
import com.medpulse.dominio.modelo.EstadoCita;
import com.medpulse.dominio.modelo.TipoCobertura;
import com.medpulse.infraestructura.adaptador.salida.persistencia.entidad.CitaMedicaEntidadJpa;
import com.medpulse.infraestructura.adaptador.salida.persistencia.repositorio.SpringDataCitaRepositorio;
import com.medpulse.infraestructura.adaptador.salida.persistencia.repositorio.SpringDataMedicoRepositorio;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class CitaRepositorioAdaptadorTest {

    @Test
    void conservaElEstadoDeLaSalaAlGuardarYRecuperarLaCita() {
        UUID citaId = UUID.randomUUID();
        CitaMedica citaDominio = new CitaMedica(
                citaId,
                UUID.randomUUID(),
                UUID.randomUUID(),
                LocalDate.now(),
                LocalTime.of(9, 0),
                LocalTime.of(9, 30),
                true,
                true,
                TipoCobertura.PARTICULAR,
                new BigDecimal("60.00"),
                EstadoCita.CONFIRMADA,
                "https://meet.test/teleconsulta");
        SpringDataCitaRepositorio citaRepo = mock(SpringDataCitaRepositorio.class);
        SpringDataMedicoRepositorio medicoRepo = mock(SpringDataMedicoRepositorio.class);
        when(citaRepo.save(any(CitaMedicaEntidadJpa.class)))
                .thenAnswer(invocacion -> invocacion.getArgument(0));
        CitaRepositorioAdaptador adaptador = new CitaRepositorioAdaptador(citaRepo, medicoRepo);

        adaptador.guardar(citaDominio);

        verify(citaRepo).save(org.mockito.ArgumentMatchers.argThat(CitaMedicaEntidadJpa::isSalaIniciada));
        CitaMedicaEntidadJpa entidad = new CitaMedicaEntidadJpa();
        entidad.setId(citaId);
        entidad.setPacienteId(citaDominio.getPacienteId());
        entidad.setMedicoId(citaDominio.getMedicoId());
        entidad.setFechaCita(citaDominio.getFechaCita());
        entidad.setHoraInicio(citaDominio.getHoraInicio());
        entidad.setHoraFin(citaDominio.getHoraFin());
        entidad.setEsTelemedicina(citaDominio.isEsTelemedicina());
        entidad.setSalaIniciada(true);
        entidad.setTipoCobertura(citaDominio.getTipoCobertura());
        entidad.setPrecioFinal(citaDominio.getPrecioFinal());
        entidad.setEstado(citaDominio.getEstado());
        entidad.setEnlaceReunion(citaDominio.getEnlaceReunion());
        when(citaRepo.findById(citaId)).thenReturn(Optional.of(entidad));

        assertTrue(adaptador.buscarPorId(citaId).orElseThrow().isSalaIniciada());
    }
}
