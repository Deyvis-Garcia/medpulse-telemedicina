package com.medpulse.infraestructura.adaptador.salida.persistencia.repositorio;

import com.medpulse.infraestructura.adaptador.salida.persistencia.entidad.HorarioMedicoEntidadJpa;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.UUID;

public interface SpringDataHorarioMedicoRepositorio extends JpaRepository<HorarioMedicoEntidadJpa, UUID> {
    List<HorarioMedicoEntidadJpa> findByMedicoIdAndDiaSemana(UUID medicoId, int diaSemana);
    List<HorarioMedicoEntidadJpa> findByMedicoIdOrderByDiaSemanaAscHoraInicioAsc(UUID medicoId);
}