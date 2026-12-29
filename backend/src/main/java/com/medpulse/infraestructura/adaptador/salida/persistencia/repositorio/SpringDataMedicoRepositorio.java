package com.medpulse.infraestructura.adaptador.salida.persistencia.repositorio;

import com.medpulse.infraestructura.adaptador.salida.persistencia.entidad.MedicoEntidadJpa;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface SpringDataMedicoRepositorio extends JpaRepository<MedicoEntidadJpa, UUID> {
    List<MedicoEntidadJpa> findByUsuarioNombreCompletoContainingIgnoreCase(String nombre);
    Optional<MedicoEntidadJpa> findByUsuarioId(UUID usuarioId);
    boolean existsByEspecialidad_Id(Integer especialidadId);
}