package com.medpulse.infraestructura.adaptador.salida.persistencia.entidad;

import jakarta.persistence.*;
import java.util.UUID;

@Entity
@Table(name = "medicos")
public class MedicoEntidadJpa {
    @Id
    private UUID id;

    @OneToOne
    @JoinColumn(name = "usuario_id", nullable = false, unique = true)
    private UsuarioEntidadJpa usuario;

    @ManyToOne
    @JoinColumn(name = "especialidad_id", nullable = false)
    private EspecialidadEntidadJpa especialidad;

    @Column(name = "numero_colegiatura", nullable = false, unique = true, length = 50)
    private String numeroColegiatura;

    public MedicoEntidadJpa() {}

    public UUID getId() { return id; }
    public void setId(UUID id) { this.id = id; }
    public UsuarioEntidadJpa getUsuario() { return usuario; }
    public void setUsuario(UsuarioEntidadJpa usuario) { this.usuario = usuario; }
    public EspecialidadEntidadJpa getEspecialidad() { return especialidad; }
    public void setEspecialidad(EspecialidadEntidadJpa especialidad) { this.especialidad = especialidad; }
    public String getNumeroColegiatura() { return numeroColegiatura; }
    public void setNumeroColegiatura(String numeroColegiatura) { this.numeroColegiatura = numeroColegiatura; }
}
