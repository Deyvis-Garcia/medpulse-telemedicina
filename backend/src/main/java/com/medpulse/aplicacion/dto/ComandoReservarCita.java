package com.medpulse.aplicacion.dto;

import com.medpulse.dominio.modelo.TipoCobertura;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.UUID;

public record ComandoReservarCita(
        UUID pacienteId,
        UUID medicoId,
        LocalDate fechaCita,
        LocalTime horaInicio,
        int duracionMinutos,
        boolean esTelemedicina,
        TipoCobertura tipoCobertura
) {}