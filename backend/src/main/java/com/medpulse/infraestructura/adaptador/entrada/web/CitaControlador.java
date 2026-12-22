package com.medpulse.infraestructura.adaptador.entrada.web;

import com.medpulse.aplicacion.dto.ComandoReservarCita;
import com.medpulse.aplicacion.dto.RespuestaCita;
import com.medpulse.dominio.modelo.TipoCobertura;
import com.medpulse.dominio.puerto.entrada.ReservarCitaCasoUso;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/citas")
public class CitaControlador {

    private final ReservarCitaCasoUso reservarCitaCasoUso;

    public CitaControlador(ReservarCitaCasoUso reservarCitaCasoUso) {
        this.reservarCitaCasoUso = reservarCitaCasoUso;
    }

    public record SolicitudReservaWeb(
            UUID medicoId,
            LocalDate fechaCita,
            LocalTime horaInicio,
            int duracionMinutos,
            boolean esTelemedicina,
            TipoCobertura tipoCobertura
    ) {}

    @PostMapping
    @PreAuthorize("hasRole('PACIENTE')")
    public ResponseEntity<RespuestaCita> reservarCita(@RequestBody SolicitudReservaWeb solicitud,
                                                      Authentication autenticacion) {
        UUID pacienteId = UUID.fromString(autenticacion.getName());
        ComandoReservarCita comando = new ComandoReservarCita(
                pacienteId,
                solicitud.medicoId(),
                solicitud.fechaCita(),
                solicitud.horaInicio(),
                solicitud.duracionMinutos() > 0 ? solicitud.duracionMinutos() : 30,
                solicitud.esTelemedicina(),
                solicitud.tipoCobertura()
        );
        return ResponseEntity.status(HttpStatus.CREATED).body(reservarCitaCasoUso.ejecutarReserva(comando));
    }
}