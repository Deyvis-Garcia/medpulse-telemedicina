package com.medpulse.infraestructura.adaptador.salida.persistencia.entidad;

import com.medpulse.dominio.modelo.EstadoCita;
import com.medpulse.dominio.modelo.TipoCobertura;
import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.UUID;

@Entity
@Table(name = "citas_medicas", uniqueConstraints = {
        @UniqueConstraint(name = "uk_medico_fecha_hora", columnNames = {"medico_id", "fecha_cita", "hora_inicio"})
})
public class CitaMedicaEntidadJpa {
    @Id
    private UUID id;

    @Column(name = "paciente_id", nullable = false)
    private UUID pacienteId;

    @Column(name = "medico_id", nullable = false)
    private UUID medicoId;

    @Column(name = "fecha_cita", nullable = false)
    private LocalDate fechaCita;

    @Column(name = "hora_inicio", nullable = false)
    private LocalTime horaInicio;

    @Column(name = "hora_fin", nullable = false)
    private LocalTime horaFin;

    @Column(name = "es_telemedicina", nullable = false)
    private boolean esTelemedicina;

    @Column(name = "sala_iniciada", nullable = false)
    private boolean salaIniciada = false;

    @Enumerated(EnumType.STRING)
    @Column(name = "tipo_cobertura", nullable = false, length = 25)
    private TipoCobertura tipoCobertura;

    @Column(name = "precio_final", nullable = false, precision = 10, scale = 2)
    private BigDecimal precioFinal;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private EstadoCita estado;

    @Column(name = "enlace_reunion")
    private String enlaceReunion;

    public CitaMedicaEntidadJpa() {}

    // Getters y Setters
    public UUID getId() { return id; }
    public void setId(UUID id) { this.id = id; }
    public UUID getPacienteId() { return pacienteId; }
    public void setPacienteId(UUID pacienteId) { this.pacienteId = pacienteId; }
    public UUID getMedicoId() { return medicoId; }
    public void setMedicoId(UUID medicoId) { this.medicoId = medicoId; }
    public LocalDate getFechaCita() { return fechaCita; }
    public void setFechaCita(LocalDate fechaCita) { this.fechaCita = fechaCita; }
    public LocalTime getHoraInicio() { return horaInicio; }
    public void setHoraInicio(LocalTime horaInicio) { this.horaInicio = horaInicio; }
    public LocalTime getHoraFin() { return horaFin; }
    public void setHoraFin(LocalTime horaFin) { this.horaFin = horaFin; }
    public boolean isEsTelemedicina() { return esTelemedicina; }
    public void setEsTelemedicina(boolean esTelemedicina) { this.esTelemedicina = esTelemedicina; }
    public boolean isSalaIniciada() { return salaIniciada; }
    public void setSalaIniciada(boolean salaIniciada) { this.salaIniciada = salaIniciada; }
    public TipoCobertura getTipoCobertura() { return tipoCobertura; }
    public void setTipoCobertura(TipoCobertura tipoCobertura) { this.tipoCobertura = tipoCobertura; }
    public BigDecimal getPrecioFinal() { return precioFinal; }
    public void setPrecioFinal(BigDecimal precioFinal) { this.precioFinal = precioFinal; }
    public EstadoCita getEstado() { return estado; }
    public void setEstado(EstadoCita estado) { this.estado = estado; }
    public String getEnlaceReunion() { return enlaceReunion; }
    public void setEnlaceReunion(String enlaceReunion) { this.enlaceReunion = enlaceReunion; }
}