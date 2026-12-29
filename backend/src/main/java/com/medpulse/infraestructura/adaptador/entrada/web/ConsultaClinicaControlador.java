package com.medpulse.infraestructura.adaptador.entrada.web;

import com.medpulse.dominio.excepcion.ReglaNegocioExcepcion;
import com.medpulse.dominio.modelo.CitaMedica;
import com.medpulse.dominio.modelo.EstadoCita;
import com.medpulse.dominio.modelo.TipoCobertura;
import com.medpulse.dominio.puerto.salida.CitaRepositorioPuerto;
import com.medpulse.infraestructura.adaptador.salida.persistencia.entidad.CitaMedicaEntidadJpa;
import com.medpulse.infraestructura.adaptador.salida.persistencia.entidad.MedicoEntidadJpa;
import com.medpulse.infraestructura.adaptador.salida.persistencia.entidad.NotaMedicaEntidadJpa;
import com.medpulse.infraestructura.adaptador.salida.persistencia.entidad.UsuarioEntidadJpa;
import com.medpulse.infraestructura.adaptador.salida.persistencia.repositorio.SpringDataCitaRepositorio;
import com.medpulse.infraestructura.adaptador.salida.persistencia.repositorio.SpringDataMedicoRepositorio;
import com.medpulse.infraestructura.adaptador.salida.persistencia.repositorio.SpringDataNotaMedicaRepositorio;
import com.medpulse.infraestructura.adaptador.salida.persistencia.repositorio.SpringDataUsuarioRepositorio;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

@RestController
@RequestMapping({"/api/v1/consultar", "/api/v1/consultas"})
public class ConsultaClinicaControlador {

    private final SpringDataCitaRepositorio citaJpaRepo;
    private final CitaRepositorioPuerto citaRepositorioPuerto;
    private final SpringDataNotaMedicaRepositorio notaRepo;
    private final SpringDataMedicoRepositorio medicoRepo;
    private final SpringDataUsuarioRepositorio usuarioRepo;

    public ConsultaClinicaControlador(
            SpringDataCitaRepositorio citaJpaRepo,
            CitaRepositorioPuerto citaRepositorioPuerto,
            SpringDataNotaMedicaRepositorio notaRepo,
            SpringDataMedicoRepositorio medicoRepo,
            SpringDataUsuarioRepositorio usuarioRepo) {
        this.citaJpaRepo = citaJpaRepo;
        this.citaRepositorioPuerto = citaRepositorioPuerto;
        this.notaRepo = notaRepo;
        this.medicoRepo = medicoRepo;
        this.usuarioRepo = usuarioRepo;
    }

    public record SolicitudNotaMedica(String diagnostico, String receta){}
    public record CitaDetalladaDto(
            UUID id,
            UUID pacienteId,
            String nombrePaciente,
            UUID medicoId,
            String nombreMedico,
            LocalDate fechaCita,
            LocalTime horaInicio,
            LocalTime horaFin,
            boolean esTelemedicina,
            boolean salaIniciada,
            TipoCobertura tipoCobertura,
            BigDecimal precioFinal,
            EstadoCita estado,
            String enlaceReunion,
            String diagnostico,
            String receta) {}
    public record RespuestaInicioTeleconsulta(String enlaceReunion, String mensaje) {}

    @GetMapping("/agenda-medico")
    @PreAuthorize("hasRole('MEDICO')")
    public ResponseEntity<List<CitaDetalladaDto>> obtenerAgendaMedico(
            Authentication auth,
            @RequestParam(name = "desdeFecha", required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate desdeFecha) {
        MedicoEntidadJpa medico = buscarMedicoAutenticado(auth);
        List<CitaMedicaEntidadJpa> citas = desdeFecha == null
                ? citaJpaRepo.findByMedicoIdOrderByFechaCitaAscHoraInicioAsc(medico.getId())
                : citaJpaRepo.findByMedicoIdAndFechaCitaGreaterThanEqualOrderByFechaCitaAscHoraInicioAsc(
                        medico.getId(), desdeFecha);
        LocalDate hoy = LocalDate.now();
        List<CitaMedicaEntidadJpa> ordenadas = citas.stream()
                .sorted((primera, segunda) -> compararCitasPorFecha(primera, segunda, hoy))
                .toList();
        return ResponseEntity.ok(enriquecerCitas(ordenadas));
    }

    @GetMapping("/mis-citas")
    @PreAuthorize(("hasRole('PACIENTE')"))
    public ResponseEntity<List<CitaDetalladaDto>> listarMisCitas(Authentication auth) {
        UUID pacienteId = UUID.fromString(auth.getName());
        return ResponseEntity.ok(enriquecerCitas(
                citaJpaRepo.findByPacienteIdOrderByFechaCitaDescHoraInicioDesc(pacienteId)));
    }

    @PatchMapping("/{citaId}/cancelar")
    @PreAuthorize("hasRole('PACIENTE')")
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

    @PatchMapping("/{citaId}/iniciar-teleconsulta")
    @PreAuthorize("hasRole('MEDICO')")
    @Transactional
    public ResponseEntity<RespuestaInicioTeleconsulta> iniciarTeleconsulta(
            @PathVariable UUID citaId,
            Authentication auth) {
        CitaMedica cita = citaRepositorioPuerto.buscarPorId(citaId)
                .orElseThrow(() -> new ReglaNegocioExcepcion("Cita no encontrada."));
        MedicoEntidadJpa medico = buscarMedicoAutenticado(auth);
        if (!cita.getMedicoId().equals(medico.getId())) {
            throw new ReglaNegocioExcepcion("No tienes permiso para iniciar esta teleconsulta.");
        }
        if (!cita.isEsTelemedicina()) {
            throw new ReglaNegocioExcepcion("La cita no es de telemedicina.");
        }
        if (cita.getEnlaceReunion() == null || cita.getEnlaceReunion().isBlank()) {
            throw new ReglaNegocioExcepcion("La cita no tiene un enlace de teleconsulta.");
        }

        cita.iniciarTeleconsulta();
        CitaMedica citaActualizada = citaRepositorioPuerto.guardar(cita);
        return ResponseEntity.ok(new RespuestaInicioTeleconsulta(
                citaActualizada.getEnlaceReunion(),
                "Teleconsulta iniciada correctamente."));
    }

    @GetMapping("/{citaId}/nota")
    @PreAuthorize("hasAnyRole('PACIENTE', 'MEDICO')")
    public ResponseEntity<NotaMedicaEntidadJpa> obtenerNotaMedica(
            @PathVariable UUID citaId,
            Authentication auth) {
        CitaMedicaEntidadJpa cita = citaJpaRepo.findById(citaId)
                .orElseThrow(() -> new ReglaNegocioExcepcion("Cita no encontrada."));
        verificarPropiedadDeCita(cita, auth);
        NotaMedicaEntidadJpa nota = notaRepo.findByCitaId(citaId)
                .orElseThrow(() -> new ReglaNegocioExcepcion("Nota médica no encontrada."));
        return ResponseEntity.ok(nota);
    }

    @PostMapping("/{citaId}/completar")
    @PreAuthorize("hasRole('MEDICO')")
    @Transactional
    public ResponseEntity<NotaMedicaEntidadJpa> completarConsulta(
            @PathVariable UUID citaId,
            @RequestBody SolicitudNotaMedica solicitud,
            Authentication auth) {
        CitaMedicaEntidadJpa cita = citaJpaRepo.findById(citaId)
                .orElseThrow(() -> new ReglaNegocioExcepcion("Cita no encontrada."));
        MedicoEntidadJpa medico = buscarMedicoAutenticado(auth);
        if (!cita.getMedicoId().equals(medico.getId())) {
            throw new ReglaNegocioExcepcion("No tienes permiso para completar esta cita.");
        }
        if (cita.getEstado() != EstadoCita.CONFIRMADA) {
            throw new ReglaNegocioExcepcion("Solo se pueden completar citas confirmadas.");
        }
        if (notaRepo.existsByCitaId(citaId)) {
            throw new ReglaNegocioExcepcion("La cita ya tiene una nota médica.");
        }

        cita.setEstado(EstadoCita.COMPLETADA);
        citaJpaRepo.save(cita);

        NotaMedicaEntidadJpa nota = new NotaMedicaEntidadJpa();
        nota.setId(UUID.randomUUID());
        nota.setCitaId(citaId);
        nota.setDiagnostico(solicitud.diagnostico());
        nota.setReceta(solicitud.receta());

        return ResponseEntity.ok(notaRepo.save(nota));
    }

    private MedicoEntidadJpa buscarMedicoAutenticado(Authentication auth) {
        UUID usuarioId = UUID.fromString(auth.getName());
        return medicoRepo.findByUsuarioId(usuarioId)
                .orElseThrow(() -> new ReglaNegocioExcepcion("Perfil médico no encontrado."));
    }

    private List<CitaDetalladaDto> enriquecerCitas(List<CitaMedicaEntidadJpa> citas) {
        if (citas.isEmpty()) {
            return List.of();
        }

        List<UUID> pacientesIds = citas.stream()
                .map(CitaMedicaEntidadJpa::getPacienteId)
                .distinct()
                .toList();
        Map<UUID, UsuarioEntidadJpa> pacientes = usuarioRepo.findAllById(pacientesIds).stream()
                .collect(Collectors.toMap(UsuarioEntidadJpa::getId, Function.identity()));

        List<UUID> medicosIds = citas.stream()
                .map(CitaMedicaEntidadJpa::getMedicoId)
                .distinct()
                .toList();
        Map<UUID, MedicoEntidadJpa> medicos = medicoRepo.findAllById(medicosIds).stream()
                .collect(Collectors.toMap(MedicoEntidadJpa::getId, Function.identity()));

        List<UUID> citasIds = citas.stream()
                .map(CitaMedicaEntidadJpa::getId)
                .toList();
        Map<UUID, NotaMedicaEntidadJpa> notas = notaRepo.findAllByCitaIdIn(citasIds).stream()
                .collect(Collectors.toMap(NotaMedicaEntidadJpa::getCitaId, Function.identity()));

        return citas.stream()
                .map(cita -> {
                    UsuarioEntidadJpa paciente = pacientes.get(cita.getPacienteId());
                    MedicoEntidadJpa medico = medicos.get(cita.getMedicoId());
                    if (paciente == null || medico == null || medico.getUsuario() == null) {
                        throw new ReglaNegocioExcepcion(
                                "No se encontraron los datos de usuario asociados a la cita.");
                    }

                    NotaMedicaEntidadJpa nota = notas.get(cita.getId());
                    return new CitaDetalladaDto(
                            cita.getId(),
                            cita.getPacienteId(),
                            paciente.getNombreCompleto(),
                            cita.getMedicoId(),
                            medico.getUsuario().getNombreCompleto(),
                            cita.getFechaCita(),
                            cita.getHoraInicio(),
                            cita.getHoraFin(),
                            cita.isEsTelemedicina(),
                            cita.isSalaIniciada(),
                            cita.getTipoCobertura(),
                            cita.getPrecioFinal(),
                            cita.getEstado(),
                            cita.getEnlaceReunion(),
                            nota == null ? null : nota.getDiagnostico(),
                            nota == null ? null : nota.getReceta());
                })
                .toList();
    }

    private int compararCitasPorFecha(
            CitaMedicaEntidadJpa primera,
            CitaMedicaEntidadJpa segunda,
            LocalDate hoy) {
        boolean primeraPasada = primera.getFechaCita().isBefore(hoy);
        boolean segundaPasada = segunda.getFechaCita().isBefore(hoy);
        int grupo = Boolean.compare(primeraPasada, segundaPasada);
        if (grupo != 0) {
            return grupo;
        }

        int fecha = primera.getFechaCita().compareTo(segunda.getFechaCita());
        if (fecha != 0) {
            return primeraPasada ? -fecha : fecha;
        }

        int hora = primera.getHoraInicio().compareTo(segunda.getHoraInicio());
        return primeraPasada ? -hora : hora;
    }

    private void verificarPropiedadDeCita(CitaMedicaEntidadJpa cita, Authentication auth) {
        UUID usuarioId = UUID.fromString(auth.getName());
        if (auth.getAuthorities().contains(new SimpleGrantedAuthority("ROLE_PACIENTE"))) {
            if (!cita.getPacienteId().equals(usuarioId)) {
                throw new ReglaNegocioExcepcion("No tienes permiso para consultar la nota de esta cita.");
            }
            return;
        }

        MedicoEntidadJpa medico = buscarMedicoAutenticado(auth);
        if (!cita.getMedicoId().equals(medico.getId())) {
            throw new ReglaNegocioExcepcion("No tienes permiso para consultar la nota de esta cita.");
        }
    }
}
