package com.medpulse.dominio.modelo;

import com.medpulse.dominio.excepcion.ReglaNegocioExcepcion;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.UUID;

public class CitaMedica {
    private UUID id;
    private UUID pacienteId;
    private UUID medicoId;
    private LocalDate fechaCita;
    private LocalTime horaInicio;
    private LocalTime horaFin;
    private boolean esTelemedicina;
    private boolean salaIniciada;
    private TipoCobertura tipoCobertura;
    private BigDecimal precioFinal;
    private EstadoCita estado;
    private String enlaceReunion;

    public CitaMedica(UUID id, UUID pacienteId, UUID medicoId, LocalDate fechaCita, LocalTime horaInicio, LocalTime horaFin, boolean esTelemedicina, TipoCobertura tipoCobertura, BigDecimal precioFinal, EstadoCita estado, String enlaceReunion){
        this(id, pacienteId, medicoId, fechaCita, horaInicio, horaFin, esTelemedicina, false,
                tipoCobertura, precioFinal, estado, enlaceReunion);
    }

    public CitaMedica(UUID id, UUID pacienteId, UUID medicoId, LocalDate fechaCita, LocalTime horaInicio, LocalTime horaFin, boolean esTelemedicina, boolean salaIniciada, TipoCobertura tipoCobertura, BigDecimal precioFinal, EstadoCita estado, String enlaceReunion){
        if (horaFin.isBefore(horaInicio) || horaFin.equals(horaInicio)){
            throw new ReglaNegocioExcepcion("La hora de fin debe ser posterior a la hora de inicio.");
        }
        this.id = id;
        this.pacienteId = pacienteId;
        this.medicoId = medicoId;
        this.fechaCita = fechaCita;
        this.horaInicio = horaInicio;
        this.horaFin = horaFin;
        this.esTelemedicina = esTelemedicina;
        this.salaIniciada = salaIniciada;
        this.tipoCobertura = tipoCobertura;
        this.precioFinal = precioFinal;
        this.estado = estado;
        this.enlaceReunion = enlaceReunion;
    }

    public void iniciarTeleconsulta() {
        if (!esTelemedicina) {
            throw new ReglaNegocioExcepcion("La cita no es de telemedicina.");
        }
        salaIniciada = true;
    }

    public void cancelar(LocalDateTime momentoActual){
        LocalDateTime inicioCita = LocalDateTime.of(this.fechaCita, this.horaInicio);
        if (momentoActual.plusHours(2).isAfter(inicioCita)){
            throw new ReglaNegocioExcepcion("No se puede cancelar una cita con menos de 2 horas de anticipación.");
        }
        this.estado = EstadoCita.CANCELADA;
    }
    // Getters
    public UUID getId() { return id; }
    public UUID getPacienteId() { return pacienteId; }
    public UUID getMedicoId() { return medicoId; }
    public LocalDate getFechaCita() { return fechaCita; }
    public LocalTime getHoraInicio() { return horaInicio; }
    public LocalTime getHoraFin() { return horaFin; }
    public boolean isEsTelemedicina() { return esTelemedicina; }
    public boolean isSalaIniciada() { return salaIniciada; }
    public TipoCobertura getTipoCobertura() { return tipoCobertura; }
    public BigDecimal getPrecioFinal() { return precioFinal; }
    public EstadoCita getEstado() { return estado; }
    public String getEnlaceReunion() { return enlaceReunion; }
}
