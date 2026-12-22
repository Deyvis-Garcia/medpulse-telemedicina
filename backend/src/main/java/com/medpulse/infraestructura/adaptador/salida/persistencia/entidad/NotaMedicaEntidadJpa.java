package com.medpulse.infraestructura.adaptador.salida.persistencia.entidad;

import jakarta.persistence.*;
import java.time.LocalDateTime;
import java.util.UUID;

@Entity
@Table(name = "notas_medicas")
public class NotaMedicaEntidadJpa {
    @Id
    private UUID id;

    @Column(name = "cita_id", nullable = false, unique = true)
    private UUID citaId;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String diagnostico;

    @Column(columnDefinition = "TEXT")
    private String receta;

    @Column(name = "creado_en")
    private LocalDateTime creadoEn = LocalDateTime.now();

    public NotaMedicaEntidadJpa() {}

    public UUID getId() {return id;}
    public void setId(UUID id) {this.id = id;}
    public UUID getCitaId() {return citaId;}
    public void setCitaId(UUID citaId) {this.citaId = citaId;}
    public String getDiagnostico() {return diagnostico;}
    public void setDiagnostico(String diagnostico) {this.diagnostico = diagnostico;}
    public String getReceta() {return receta;}
    public void setReceta(String receta) {this.receta = receta;}
    public LocalDateTime getCreadoEn() {return creadoEn;}
}
