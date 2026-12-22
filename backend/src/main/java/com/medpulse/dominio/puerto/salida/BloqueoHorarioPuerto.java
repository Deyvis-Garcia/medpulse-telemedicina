package com.medpulse.dominio.puerto.salida;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.UUID;

public interface BloqueoHorarioPuerto {
    boolean intentarBloquearHorario(UUID medicoId, LocalDate fecha, LocalTime horaInicio, UUID pacienteId, long segundosExpiracion);
    void liberarBloqueo(UUID medicoId, LocalDate fecha, LocalTime horaInicio);
}
