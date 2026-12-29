package com.medpulse.infraestructura.adaptador.salida.persistencia.repositorio;

import com.medpulse.dominio.modelo.EstadoCita;
import com.medpulse.infraestructura.adaptador.salida.persistencia.entidad.CitaMedicaEntidadJpa;
import org.springframework.data.jpa.repository.JpaRepository;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.UUID;

public interface SpringDataCitaRepositorio extends JpaRepository<CitaMedicaEntidadJpa, UUID> {
    boolean existsByMedicoIdAndFechaCitaAndHoraInicioAndEstadoNot(UUID medicoId, LocalDate fechaCita, LocalTime horaInicio, EstadoCita estadoExcluido);
    List<CitaMedicaEntidadJpa> findByPacienteIdOrderByFechaCitaDescHoraInicioDesc(UUID pacienteId);
    List<CitaMedicaEntidadJpa> findByMedicoIdOrderByFechaCitaAscHoraInicioAsc(UUID medicoId);
    List<CitaMedicaEntidadJpa> findByMedicoIdAndFechaCitaGreaterThanEqualOrderByFechaCitaAscHoraInicioAsc(
            UUID medicoId,
            LocalDate fechaCita);
    List<CitaMedicaEntidadJpa> findByMedicoIdAndFechaCitaAndEstadoNot(UUID medicoId, LocalDate fechaCita, EstadoCita estadoExcluido);
}