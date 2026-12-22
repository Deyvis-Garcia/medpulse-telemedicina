package com.medpulse.infraestructura.configuracion;

import com.medpulse.dominio.modelo.RolUsuario;
import com.medpulse.infraestructura.adaptador.salida.persistencia.entidad.*;
import com.medpulse.infraestructura.adaptador.salida.persistencia.repositorio.*;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.time.LocalTime;
import java.util.UUID;

@Component
public class CargadorDatosIniciales implements CommandLineRunner {

    private final SpringDataEspecialidadRepositorio especialidadRepo;
    private final SpringDataUsuarioRepositorio usuarioRepo;
    private final SpringDataMedicoRepositorio medicoRepo;
    private final SpringDataHorarioMedicoRepositorio horarioRepo;
    private final PasswordEncoder passwordEncoder;

    public CargadorDatosIniciales(SpringDataEspecialidadRepositorio especialidadRepo,
                                  SpringDataUsuarioRepositorio usuarioRepo,
                                  SpringDataMedicoRepositorio medicoRepo,
                                  SpringDataHorarioMedicoRepositorio horarioRepo,
                                  PasswordEncoder passwordEncoder) {
        this.especialidadRepo = especialidadRepo;
        this.usuarioRepo = usuarioRepo;
        this.medicoRepo = medicoRepo;
        this.horarioRepo = horarioRepo;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public void run(String... args) {
        if (especialidadRepo.count() > 0) return;

        EspecialidadEntidadJpa cardiologia = crearEspecialidad("Cardiología", new BigDecimal("150.00"));
        EspecialidadEntidadJpa medicinaGeneral = crearEspecialidad("Medicina General", new BigDecimal("80.00"));
        crearEspecialidad("Dermatología", new BigDecimal("120.00"));

        UsuarioEntidadJpa userDrHouse = crearUsuario("house@medpulse.com", "Doctor123*", "Dr. Gregory House", RolUsuario.MEDICO);
        MedicoEntidadJpa drHouse = crearMedico(userDrHouse, cardiologia, "CMP-45890");

        UsuarioEntidadJpa userDraGrey = crearUsuario("grey@medpulse.com", "Doctor123*", "Dra. Meredith Grey", RolUsuario.MEDICO);
        MedicoEntidadJpa draGrey = crearMedico(userDraGrey, medicinaGeneral, "CMP-78211");

        // Horarios Lunes (1) a Viernes (5) de 08:00 a 13:00
        for (int dia = 1; dia <= 5; dia++) {
            crearHorario(drHouse.getId(), dia, LocalTime.of(8, 0), LocalTime.of(13, 0));
            crearHorario(draGrey.getId(), dia, LocalTime.of(9, 0), LocalTime.of(14, 0));
        }

        crearUsuario("paciente@medpulse.com", "Paciente123*", "Carlos Mendoza", RolUsuario.PACIENTE);
        crearUsuario("admin@medpulse.com", "Admin123*", "Administrador MedPulse", RolUsuario.ADMINISTRADOR);
        System.out.println(">>> Datos iniciales de MedPulse cargados correctamente.");
    }

    private EspecialidadEntidadJpa crearEspecialidad(String nombre, BigDecimal tarifa) {
        EspecialidadEntidadJpa esp = new EspecialidadEntidadJpa();
        esp.setNombre(nombre);
        esp.setTarifaBase(tarifa);
        return especialidadRepo.save(esp);
    }

    private UsuarioEntidadJpa crearUsuario(String correo, String pass, String nombre, RolUsuario rol) {
        UsuarioEntidadJpa u = new UsuarioEntidadJpa();
        u.setId(UUID.randomUUID());
        u.setCorreo(correo);
        u.setContrasenaHash(passwordEncoder.encode(pass));
        u.setNombreCompleto(nombre);
        u.setRol(rol);
        return usuarioRepo.save(u);
    }

    private MedicoEntidadJpa crearMedico(UsuarioEntidadJpa usuario, EspecialidadEntidadJpa esp, String cmp) {
        MedicoEntidadJpa m = new MedicoEntidadJpa();
        m.setId(UUID.randomUUID());
        m.setUsuario(usuario);
        m.setEspecialidad(esp);
        m.setNumeroColegiatura(cmp);
        return medicoRepo.save(m);
    }

    private void crearHorario(UUID medicoId, int dia, LocalTime inicio, LocalTime fin) {
        HorarioMedicoEntidadJpa h = new HorarioMedicoEntidadJpa();
        h.setId(UUID.randomUUID());
        h.setMedicoId(medicoId);
        h.setDiaSemana(dia);
        h.setHoraInicio(inicio);
        h.setHoraFin(fin);
        horarioRepo.save(h);
    }
}