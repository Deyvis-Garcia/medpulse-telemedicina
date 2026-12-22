package com.medpulse.infraestructura.adaptador.salida.persistencia.repositorio;

import com.medpulse.dominio.modelo.RolUsuario;
import com.medpulse.infraestructura.adaptador.salida.persistencia.entidad.MedicoEntidadJpa;
import com.medpulse.infraestructura.adaptador.salida.persistencia.entidad.UsuarioEntidadJpa;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface SpringDataUsuarioRepositorio extends JpaRepository<UsuarioEntidadJpa, UUID> {
    Optional<UsuarioEntidadJpa> findByCorreo(String correo);
    boolean existsByCorreo(String correo);
    List<UsuarioEntidadJpa> findByRolAndNombreCompletoContainingIgnoreCase(RolUsuario rol, String nombre);
}