package com.medpulse.infraestructura.adaptador.entrada.web;

import com.medpulse.dominio.modelo.EstadoCita;
import com.medpulse.infraestructura.adaptador.salida.persistencia.entidad.CitaMedicaEntidadJpa;
import com.medpulse.infraestructura.adaptador.salida.persistencia.entidad.EspecialidadEntidadJpa;
import com.medpulse.infraestructura.adaptador.salida.persistencia.entidad.HorarioMedicoEntidadJpa;
import com.medpulse.infraestructura.adaptador.salida.persistencia.repositorio.*;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.*;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/v1/medicos")
public class MedicoControlador {
    private final SpringDataEspecialidadRepositorio especialidadRepo;
    private final SpringDataMedicoRepositorio medicoRepo;
    private final SpringDataHorarioMedicoRepositorio horarioRepo;
    private final SpringDataCitaRepositorio citaRepo;
    private final StringRedisTemplate redisTemplate;

    public MedicoControlador(SpringDataEspecialidadRepositorio especialidadRepo, SpringDataMedicoRepositorio medicoRepo, SpringDataHorarioMedicoRepositorio horarioRepo, SpringDataCitaRepositorio citaRepo, StringRedisTemplate redisTemplate) {
        this.especialidadRepo = especialidadRepo;
        this.medicoRepo = medicoRepo;
        this.horarioRepo = horarioRepo;
        this.citaRepo = citaRepo;
        this.redisTemplate = redisTemplate;
    }
    public record MedicoResumenDto(UUID id, String nombreCompleto, String especialidad, BigDecimal tarifaBase, String colegiatura){}
    public record BloqueoHorarioDto(LocalTime horaInicio, LocalTime horaFin, boolean disponible){}

    @GetMapping("/especialidades")
    public ResponseEntity<List<EspecialidadEntidadJpa>> listarEspecialidades() {
        return ResponseEntity.ok(especialidadRepo.findAll());
    }

    @GetMapping
    public ResponseEntity<List<MedicoResumenDto>> ListarMedicos(@RequestParam(required = false) Integer especialidadId) {
        var medicos = medicoRepo.findAll().stream().filter(m -> especialidadId == null || m.getEspecialidad().getId().equals(especialidadId))
                .map(m -> new MedicoResumenDto(
                        m.getId(),
                        m.getUsuario().getNombreCompleto(),
                        m.getEspecialidad().getNombre(),
                        m.getEspecialidad().getTarifaBase(),
                        m.getNumeroColegiatura()
                )).toList();
        return ResponseEntity.ok(medicos);
    }
    @GetMapping("/{medicoId}/disponibilidad")
    public ResponseEntity<List<BloqueoHorarioDto>> obtenerDisponibilidad(
            @PathVariable UUID medicoId,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fecha) {
        int diaSemana = fecha.getDayOfWeek().getValue();
        List<HorarioMedicoEntidadJpa> turnos = horarioRepo.findByMedicoIdAndDiaSemana(medicoId, diaSemana);
        System.out.println("Disponibilidad - medicoId: " + medicoId
                + ", fecha: " + fecha
                + ", diaSemana: " + diaSemana
                + ", turnos: " + turnos.size());

        Set<LocalTime> horasOcupadas = citaRepo.findByMedicoIdAndFechaCitaAndEstadoNot(medicoId, fecha, EstadoCita.CANCELADA).stream().map(CitaMedicaEntidadJpa::getHoraInicio).collect(Collectors.toSet());
        List<BloqueoHorarioDto> bloques = new ArrayList<>();
        for (HorarioMedicoEntidadJpa turno : turnos) {
            LocalTime horaInicio = turno.getHoraInicio();
            LocalTime horaFin = turno.getHoraFin();
            if (turno.getDiaSemana() != diaSemana
                    || horaInicio == null
                    || horaFin == null
                    || !horaInicio.isBefore(horaFin)) {
                continue;
            }

            LocalTime cursor = horaInicio;
            while (cursor.plusMinutes(30).compareTo(horaFin) <= 0) {
                String claveRedis = String.format("bloqueo_horario:%s:%s:%s", medicoId, fecha, cursor);
                boolean bloqueoEnRedis = Boolean.TRUE.equals(redisTemplate.hasKey(claveRedis));
                boolean libre = !horasOcupadas.contains(cursor) && !bloqueoEnRedis;

                bloques.add(new BloqueoHorarioDto(cursor, cursor.plusMinutes(30), libre));
                cursor = cursor.plusMinutes(30);
            }
        }
        return ResponseEntity.ok(bloques);
    }
}
