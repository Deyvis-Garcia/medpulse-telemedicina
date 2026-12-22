package com.medpulse.infraestructura.adaptador.salida.persistencia.repositorio;

import com.medpulse.infraestructura.adaptador.salida.persistencia.entidad.EspecialidadEntidadJpa;
import org.springframework.data.jpa.repository.JpaRepository;

public interface SpringDataEspecialidadRepositorio extends JpaRepository<EspecialidadEntidadJpa, Integer> {
}
