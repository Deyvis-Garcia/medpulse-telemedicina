package com.medpulse.dominio.puerto.salida;

import com.medpulse.dominio.modelo.CitaMedica;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.Optional;
import java.util.UUID;

public interface CitaRepositorioPuerto {
    CitaMedica guardar(CitaMedica cita);
    Optional<CitaMedica> buscarPorId(UUID citaId);
    boolean existeCitaActivaEnHorario(UUID medicoId, LocalDate fecha, LocalTime horaInicio);
    BigDecimal obtenerTarifaBasePorMedico(UUID medicoId);
}