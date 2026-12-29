package com.medpulse.infraestructura.adaptador.entrada.web;

import com.medpulse.dominio.excepcion.ReglaNegocioExcepcion;
import com.medpulse.dominio.modelo.RolUsuario;
import com.medpulse.infraestructura.adaptador.salida.persistencia.entidad.EspecialidadEntidadJpa;
import com.medpulse.infraestructura.adaptador.salida.persistencia.entidad.HorarioMedicoEntidadJpa;
import com.medpulse.infraestructura.adaptador.salida.persistencia.entidad.MedicoEntidadJpa;
import com.medpulse.infraestructura.adaptador.salida.persistencia.entidad.UsuarioEntidadJpa;
import com.medpulse.infraestructura.adaptador.salida.persistencia.repositorio.SpringDataEspecialidadRepositorio;
import com.medpulse.infraestructura.adaptador.salida.persistencia.repositorio.SpringDataHorarioMedicoRepositorio;
import com.medpulse.infraestructura.adaptador.salida.persistencia.repositorio.SpringDataMedicoRepositorio;
import com.medpulse.infraestructura.adaptador.salida.persistencia.repositorio.SpringDataUsuarioRepositorio;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.LocalTime;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/admin")
@PreAuthorize("hasRole('ADMINISTRADOR')")
public class AdminControlador {

    private final SpringDataUsuarioRepositorio usuarioRepo;
    private final SpringDataMedicoRepositorio medicoRepo;
    private final SpringDataEspecialidadRepositorio especialidadRepo;
    private final SpringDataHorarioMedicoRepositorio horarioRepo;
    private final PasswordEncoder passwordEncoder;

    public AdminControlador(SpringDataUsuarioRepositorio usuarioRepo, SpringDataMedicoRepositorio medicoRepo, SpringDataEspecialidadRepositorio especialidadRepo, SpringDataHorarioMedicoRepositorio horarioRepo, PasswordEncoder passwordEncoder) {
        this.usuarioRepo = usuarioRepo;
        this.medicoRepo = medicoRepo;
        this.especialidadRepo = especialidadRepo;
        this.horarioRepo = horarioRepo;
        this.passwordEncoder = passwordEncoder;
    }

    public record SolicitudCrearMedico(String nombreCompleto, String correo, String contrasenaTemporal, Integer especialidadId, String numeroColegiatura) {}
    public record SolicitudCrearEspecialidad(String nombre, BigDecimal tarifaBase) {}
    public record SolicitudActualizarEspecialidad(String nombre, BigDecimal tarifaBase) {}
    public record SolicitudRegistrarHorario(int diaSemana, LocalTime horaInicio, LocalTime horaFin) {}
    public record SolicitudActualizarHorario(int diaSemana, LocalTime horaInicio, LocalTime horaFin) {}
    public record ResumenEspecialidadDto(Integer id, String nombre, BigDecimal tarifaBase) {}
    public record ResumenHorarioDto(UUID id, UUID medicoId, int diaSemana, LocalTime horaInicio, LocalTime horaFin) {}
    public record ResumenPacienteDto(UUID id, String nombreCompleto, String correo, boolean activo) {}
    public record SolicitudActualizarPaciente(String nombreCompleto, String correo, Boolean activo) {}
    public record ResumenMedicoAdminDto(UUID medicoId, UUID usuarioId, String nombreCompleto, String correo, Integer especialidadId, String especialidadNombre, String numeroColegiatura, boolean activo) {}
    public record SolicitudActualizarMedico(String nombreCompleto, String correo, Integer especialidadId, String numeroColegiatura, Boolean activo) {}

    @PostMapping("/medicos")
    @Transactional
    public ResponseEntity<Map<String, Object>> crearMedico(@RequestBody SolicitudCrearMedico solicitud) {
        if (usuarioRepo.existsByCorreo(solicitud.correo())) {
            throw new ReglaNegocioExcepcion("El correo ya está registrado.");
        }

        EspecialidadEntidadJpa especialidad = especialidadRepo.findById(solicitud.especialidadId())
                .orElseThrow(() -> new ReglaNegocioExcepcion("Especialidad no encontrada."));

        UsuarioEntidadJpa usuario = new UsuarioEntidadJpa();
        usuario.setId(UUID.randomUUID());
        usuario.setNombreCompleto(solicitud.nombreCompleto());
        usuario.setCorreo(solicitud.correo());
        usuario.setContrasenaHash(passwordEncoder.encode(solicitud.contrasenaTemporal()));
        usuario.setRol(RolUsuario.MEDICO);
        usuarioRepo.save(usuario);

        MedicoEntidadJpa medico = new MedicoEntidadJpa();
        medico.setId(UUID.randomUUID());
        medico.setUsuario(usuario);
        medico.setEspecialidad(especialidad);
        medico.setNumeroColegiatura(solicitud.numeroColegiatura());
        medicoRepo.save(medico);

        return ResponseEntity.status(HttpStatus.CREATED).body(Map.of(
                "mensaje", "Médico registrado exitosamente.",
                "medicoId", medico.getId(),
                "correo", usuario.getCorreo(),
                "colegiatura", medico.getNumeroColegiatura()
        ));
    }

    @PostMapping("/especialidades")
    public ResponseEntity<EspecialidadEntidadJpa> crearEspecialidad(@RequestBody SolicitudCrearEspecialidad solicitud) {
        EspecialidadEntidadJpa especialidad = new EspecialidadEntidadJpa();
        especialidad.setNombre(solicitud.nombre());
        especialidad.setTarifaBase(solicitud.tarifaBase());
        return ResponseEntity.status(HttpStatus.CREATED).body(especialidadRepo.save(especialidad));
    }

    @GetMapping("/especialidades")
    public ResponseEntity<List<ResumenEspecialidadDto>> listarEspecialidades() {
        List<ResumenEspecialidadDto> especialidades = especialidadRepo.findAll().stream()
                .map(especialidad -> new ResumenEspecialidadDto(
                        especialidad.getId(),
                        especialidad.getNombre(),
                        especialidad.getTarifaBase()))
                .toList();
        return ResponseEntity.ok(especialidades);
    }

    @PutMapping("/especialidades/{especialidadId}")
    @Transactional
    public ResponseEntity<ResumenEspecialidadDto> actualizarEspecialidad(
            @PathVariable Integer especialidadId,
            @RequestBody SolicitudActualizarEspecialidad solicitud) {
        EspecialidadEntidadJpa especialidad = especialidadRepo.findById(especialidadId)
                .orElseThrow(() -> new ReglaNegocioExcepcion("Especialidad no encontrada."));
        especialidad.setNombre(solicitud.nombre());
        especialidad.setTarifaBase(solicitud.tarifaBase());
        especialidad = especialidadRepo.save(especialidad);
        return ResponseEntity.ok(new ResumenEspecialidadDto(
                especialidad.getId(),
                especialidad.getNombre(),
                especialidad.getTarifaBase()));
    }

    @DeleteMapping("/especialidades/{especialidadId}")
    @Transactional
    public ResponseEntity<Void> eliminarEspecialidad(@PathVariable Integer especialidadId) {
        EspecialidadEntidadJpa especialidad = especialidadRepo.findById(especialidadId)
                .orElseThrow(() -> new ReglaNegocioExcepcion("Especialidad no encontrada."));
        if (medicoRepo.existsByEspecialidad_Id(especialidadId)) {
            throw new ReglaNegocioExcepcion("No se puede eliminar una especialidad con médicos asignados.");
        }
        especialidadRepo.delete(especialidad);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/medicos/{medicoId}/horarios")
    public ResponseEntity<HorarioMedicoEntidadJpa> registrarHorario(
            @PathVariable UUID medicoId,
            @RequestBody SolicitudRegistrarHorario solicitud) {
        medicoRepo.findById(medicoId)
                .orElseThrow(() -> new ReglaNegocioExcepcion("Médico no encontrado."));
        if (solicitud.diaSemana() < 1 || solicitud.diaSemana() > 7
                || solicitud.horaInicio() == null || solicitud.horaFin() == null
                || !solicitud.horaInicio().isBefore(solicitud.horaFin())) {
            throw new ReglaNegocioExcepcion("El horario semanal especificado no es válido.");
        }

        HorarioMedicoEntidadJpa horario = new HorarioMedicoEntidadJpa();
        horario.setId(UUID.randomUUID());
        horario.setMedicoId(medicoId);
        horario.setDiaSemana(solicitud.diaSemana());
        horario.setHoraInicio(solicitud.horaInicio());
        horario.setHoraFin(solicitud.horaFin());
        return ResponseEntity.status(HttpStatus.CREATED).body(horarioRepo.save(horario));
    }

    @GetMapping("/medicos/{medicoId}/horarios")
    public ResponseEntity<List<ResumenHorarioDto>> listarHorariosMedico(@PathVariable UUID medicoId) {
        medicoRepo.findById(medicoId)
                .orElseThrow(() -> new ReglaNegocioExcepcion("Médico no encontrado."));
        List<ResumenHorarioDto> horarios = horarioRepo
                .findByMedicoIdOrderByDiaSemanaAscHoraInicioAsc(medicoId).stream()
                .map(this::resumirHorario)
                .toList();
        return ResponseEntity.ok(horarios);
    }

    @PutMapping("/horarios/{horarioId}")
    @Transactional
    public ResponseEntity<ResumenHorarioDto> actualizarHorario(
            @PathVariable UUID horarioId,
            @RequestBody SolicitudActualizarHorario solicitud) {
        if (solicitud.diaSemana() < 1 || solicitud.diaSemana() > 7
                || solicitud.horaInicio() == null || solicitud.horaFin() == null
                || !solicitud.horaInicio().isBefore(solicitud.horaFin())) {
            throw new ReglaNegocioExcepcion("El horario semanal especificado no es válido.");
        }
        HorarioMedicoEntidadJpa horario = horarioRepo.findById(horarioId)
                .orElseThrow(() -> new ReglaNegocioExcepcion("Horario no encontrado."));
        horario.setDiaSemana(solicitud.diaSemana());
        horario.setHoraInicio(solicitud.horaInicio());
        horario.setHoraFin(solicitud.horaFin());
        return ResponseEntity.ok(resumirHorario(horarioRepo.save(horario)));
    }

    @DeleteMapping("/horarios/{horarioId}")
    @Transactional
    public ResponseEntity<Void> eliminarHorario(@PathVariable UUID horarioId) {
        HorarioMedicoEntidadJpa horario = horarioRepo.findById(horarioId)
                .orElseThrow(() -> new ReglaNegocioExcepcion("Horario no encontrado."));
        horarioRepo.delete(horario);
        return ResponseEntity.noContent().build();
    }

    // --- GESTIÓN DE PACIENTES (CLIENTES) ---
    @GetMapping("/pacientes")
    public ResponseEntity<List<ResumenPacienteDto>> listarPacientes(@RequestParam(required = false, defaultValue = "") String nombre) {
        var lista = usuarioRepo.findByRolAndNombreCompletoContainingIgnoreCase(RolUsuario.PACIENTE, nombre.trim()).stream()
                .map(u -> new ResumenPacienteDto(u.getId(), u.getNombreCompleto(), u.getCorreo(), u.isActivo())).toList();
        return ResponseEntity.ok(lista);
    }

    @PutMapping("/pacientes/{usuarioId}")
    public ResponseEntity<ResumenPacienteDto> actualizarPaciente(@PathVariable UUID usuarioId, @RequestBody SolicitudActualizarPaciente solicitud) {
        UsuarioEntidadJpa usuario = usuarioRepo.findById(usuarioId).orElseThrow(() -> new ReglaNegocioExcepcion("Paciente no encontrado."));
        if (usuario.getRol() != RolUsuario.PACIENTE) {
            throw new ReglaNegocioExcepcion("El usuario especificado no tiene rol PACIENTE.");
        }
        actualizarDatosBaseUsuario(usuario, solicitud.correo(), solicitud.nombreCompleto(), solicitud.activo());

        return ResponseEntity.ok(new ResumenPacienteDto(
                usuario.getId(),
                usuario.getNombreCompleto(),
                usuario.getCorreo(),
                usuario.isActivo()
        ));
    }

    // --- GESTIÓN DE MÉDICOS ---
    @GetMapping("/medicos")
    public ResponseEntity<List<ResumenMedicoAdminDto>> listarMedicos(@RequestParam(required = false, defaultValue = "") String nombre) {
        var lista = medicoRepo.findByUsuarioNombreCompletoContainingIgnoreCase(nombre.trim())
                .stream()
                .map(m -> new ResumenMedicoAdminDto(
                        m.getId(),
                        m.getUsuario().getId(),
                        m.getUsuario().getNombreCompleto(),
                        m.getUsuario().getCorreo(),
                        m.getEspecialidad().getId(),
                        m.getEspecialidad().getNombre(),
                        m.getNumeroColegiatura(),
                        m.getUsuario().isActivo()
                ))
                .toList();
        return ResponseEntity.ok(lista);
    }

    @PutMapping("/medicos/{medicoId}")
    @Transactional
    public ResponseEntity<ResumenMedicoAdminDto> actualizarMedico(@PathVariable UUID medicoId, @RequestBody SolicitudActualizarMedico solicitud) {
        MedicoEntidadJpa medico = medicoRepo.findById(medicoId)
                .orElseThrow(() -> new ReglaNegocioExcepcion("Médico no encontrado."));
        UsuarioEntidadJpa usuario = medico.getUsuario();

        actualizarDatosBaseUsuario(usuario, solicitud.correo(), solicitud.nombreCompleto(), solicitud.activo());

        if (solicitud.especialidadId() != null) {
            EspecialidadEntidadJpa esp = especialidadRepo.findById(solicitud.especialidadId()).orElseThrow(() -> new ReglaNegocioExcepcion("Especialidad no encontrada."));
            medico.setEspecialidad(esp);
        }
        if (solicitud.numeroColegiatura() != null) {
            medico.setNumeroColegiatura(solicitud.numeroColegiatura());
        }
        medicoRepo.save(medico);

        return ResponseEntity.ok(new ResumenMedicoAdminDto(
                medico.getId(),
                usuario.getId(),
                usuario.getNombreCompleto(),
                usuario.getCorreo(),
                medico.getEspecialidad().getId(),
                medico.getEspecialidad().getNombre(),
                medico.getNumeroColegiatura(),
                usuario.isActivo()
        ));
    }

    private void actualizarDatosBaseUsuario(UsuarioEntidadJpa usuario, String correo, String nombreCompleto, Boolean activo) {
        if (correo != null && !correo.equalsIgnoreCase(usuario.getCorreo())) {
            if (usuarioRepo.existsByCorreo(correo)) {
                throw new ReglaNegocioExcepcion("El nuevo correo ya está en uso por otro usuario.");
            }
            usuario.setCorreo(correo);
        }
        if (nombreCompleto != null) usuario.setNombreCompleto(nombreCompleto);
        if (activo != null) usuario.setActivo(activo);
        usuarioRepo.save(usuario);
    }

    private ResumenHorarioDto resumirHorario(HorarioMedicoEntidadJpa horario) {
        return new ResumenHorarioDto(
                horario.getId(),
                horario.getMedicoId(),
                horario.getDiaSemana(),
                horario.getHoraInicio(),
                horario.getHoraFin());
    }
}
