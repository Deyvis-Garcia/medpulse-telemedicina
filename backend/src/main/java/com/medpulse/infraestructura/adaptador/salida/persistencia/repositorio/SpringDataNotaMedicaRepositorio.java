package com.medpulse.infraestructura.adaptador.salida.persistencia.repositorio;

import com.medpulse.infraestructura.adaptador.salida.persistencia.entidad.NotaMedicaEntidadJpa;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface SpringDataNotaMedicaRepositorio extends JpaRepository<NotaMedicaEntidadJpa, UUID> {
    Optional<NotaMedicaEntidadJpa> findByCitaId(UUID citaId);
    List<NotaMedicaEntidadJpa> findAllByCitaIdIn(List<UUID> citaIds);
    boolean existsByCitaId(UUID citaId);
}