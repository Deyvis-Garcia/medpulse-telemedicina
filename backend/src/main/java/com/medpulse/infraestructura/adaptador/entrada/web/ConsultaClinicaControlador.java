package com.medpulse.infraestructura.adaptador.entrada.web;

import com.medpulse.dominio.excepcion.ReglaNegocioExcepcion;
import com.medpulse.dominio.modelo.CitaMedica;
import com.medpulse.dominio.modelo.EstadoCita;
import com.medpulse.dominio.puerto.salida.CitaRepositorioPuerto;
import com.medpulse.infraestructura.adaptador.salida.persistencia.entidad.CitaMedicaEntidadJpa;
import com.medpulse.infraestructura.adaptador.salida.persistencia.entidad.NotaMedicaEntidadJpa;
import com.medpulse.infraestructura.adaptador.salida.persistencia.repositorio.SpringDataCitaRepositorio;
import com.medpulse.infraestructura.adaptador.salida.persistencia.repositorio.SpringDataNotaMedicaRepositorio;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PostAuthorize;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping({"/api/v1/consultar", "/api/v1/consultas"})
public class ConsultaClinicaControlador {

    private final SpringDataCitaRepositorio citaJpaRepo;
    private final CitaRepositorioPuerto citaRepositorioPuerto;
    private final SpringDataNotaMedicaRepositorio notaRepo;

    public ConsultaClinicaControlador(SpringDataCitaRepositorio citaJpaRepo, CitaRepositorioPuerto citaRepositorioPuerto, SpringDataNotaMedicaRepositorio notaRepo) {
        this.citaJpaRepo = citaJpaRepo;
        this.citaRepositorioPuerto = citaRepositorioPuerto;
        this.notaRepo = notaRepo;
    }

    public record SolicitudNotaMedica(String diagnostico, String receta){}
    @GetMapping("/mis-citas")
    @PreAuthorize(("hasRole('PACIENTE')"))
    public ResponseEntity<List<CitaMedicaEntidadJpa>> listarMisCitas( Authentication auth) {
        UUID pacienteId = UUID.fromString(auth.getName());
        return ResponseEntity.ok(citaJpaRepo.findByPacienteIdOrderByFechaCitaDescHoraInicioDesc(pacienteId));
    }

    @PatchMapping("/{citaId}/cancelar")
    @PostAuthorize("hasRole('PACIENTE')")
    public ResponseEntity<Map<String, String>> cancelarCita(@PathVariable UUID citaId, Authentication auth){
        UUID pacienteId = UUID.fromString(auth.getName());
        CitaMedica cita = citaRepositorioPuerto.buscarPorId(citaId).orElseThrow(() -> new ReglaNegocioExcepcion("Cita no encontrada"));

        if(!cita.getPacienteId().equals(pacienteId)){
            throw  new ReglaNegocioExcepcion("No tienes permiso para cancelar esta cita.");
        }
        cita.cancelar(LocalDateTime.now());
        citaRepositorioPuerto.guardar(cita);
        return ResponseEntity.ok(Map.of("mensaje", "Cita cancelada correctamente."));
    }
    @PostMapping("/{citaId}/completar")
    @PreAuthorize("hasRole('MEDICO')")
    public ResponseEntity<NotaMedicaEntidadJpa> completarConsulta(@PathVariable UUID citaId, @RequestBody SolicitudNotaMedica solicitud){
        CitaMedicaEntidadJpa cita = citaJpaRepo.findById(citaId).orElseThrow(() -> new ReglaNegocioExcepcion("Cita no encontrada."));
        cita.setEstado(EstadoCita.COMPLETADA);
        citaJpaRepo.save(cita);

        NotaMedicaEntidadJpa nota = new NotaMedicaEntidadJpa();
        nota.setId(UUID.randomUUID());
        nota.setCitaId(citaId);
        nota.setDiagnostico(solicitud.diagnostico());
        nota.setReceta(solicitud.receta());

        return ResponseEntity.ok(notaRepo.save(nota));
    }
}
