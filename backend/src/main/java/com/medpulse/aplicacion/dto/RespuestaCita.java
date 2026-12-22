package com.medpulse.aplicacion.dto;

import com.medpulse.dominio.modelo.EstadoCita;
import com.medpulse.dominio.modelo.TipoCobertura;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.UUID;

public record RespuestaCita(
        UUID id,
        UUID pacienteId,
        UUID medicoId,
        LocalDate fechaCita,
        LocalTime horaInicio,
        LocalTime horaFin,
        boolean esTelemedicina,
        TipoCobertura tipoCobertura,
        BigDecimal precioFinal,
        EstadoCita estado,
        String enlaceReunion
) {}