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
import org.junit.jupiter.api.Test;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class ConsultaClinicaControladorTest {

    @Test
    void completarConsultaRechazaUnaCitaDeOtroMedico() {
        UUID usuarioId = UUID.randomUUID();
        UUID medicoAutenticadoId = UUID.randomUUID();
        UUID citaId = UUID.randomUUID();
        CitaMedicaEntidadJpa cita = cita(citaId, UUID.randomUUID(), EstadoCita.CONFIRMADA);
        SpringDataCitaRepositorio citaRepo = mock(SpringDataCitaRepositorio.class);
        SpringDataNotaMedicaRepositorio notaRepo = mock(SpringDataNotaMedicaRepositorio.class);
        SpringDataMedicoRepositorio medicoRepo = mock(SpringDataMedicoRepositorio.class);
        MedicoEntidadJpa medico = new MedicoEntidadJpa();
        medico.setId(medicoAutenticadoId);
        when(citaRepo.findById(citaId)).thenReturn(Optional.of(cita));
        when(medicoRepo.findByUsuarioId(usuarioId)).thenReturn(Optional.of(medico));
        ConsultaClinicaControlador controlador = controlador(citaRepo, notaRepo, medicoRepo);

        assertThrows(ReglaNegocioExcepcion.class, () -> controlador.completarConsulta(
                citaId,
                new ConsultaClinicaControlador.SolicitudNotaMedica("Diagnóstico", "Receta"),
                autenticacion(usuarioId, "ROLE_MEDICO")));

        verify(citaRepo, never()).save(cita);
        verify(notaRepo, never()).save(org.mockito.ArgumentMatchers.any());
    }

    @Test
    void completarConsultaRechazaCitasQueNoEstanConfirmadas() {
        UUID usuarioId = UUID.randomUUID();
        UUID medicoId = UUID.randomUUID();
        UUID citaId = UUID.randomUUID();
        CitaMedicaEntidadJpa cita = cita(citaId, medicoId, EstadoCita.CANCELADA);
        SpringDataCitaRepositorio citaRepo = mock(SpringDataCitaRepositorio.class);
        SpringDataNotaMedicaRepositorio notaRepo = mock(SpringDataNotaMedicaRepositorio.class);
        SpringDataMedicoRepositorio medicoRepo = mock(SpringDataMedicoRepositorio.class);
        MedicoEntidadJpa medico = new MedicoEntidadJpa();
        medico.setId(medicoId);
        when(citaRepo.findById(citaId)).thenReturn(Optional.of(cita));
        when(medicoRepo.findByUsuarioId(usuarioId)).thenReturn(Optional.of(medico));
        ConsultaClinicaControlador controlador = controlador(citaRepo, notaRepo, medicoRepo);

        assertThrows(ReglaNegocioExcepcion.class, () -> controlador.completarConsulta(
                citaId,
                new ConsultaClinicaControlador.SolicitudNotaMedica("Diagnóstico", "Receta"),
                autenticacion(usuarioId, "ROLE_MEDICO")));

        verify(citaRepo, never()).save(cita);
        verify(notaRepo, never()).save(org.mockito.ArgumentMatchers.any());
    }

    @Test
    void pacienteNoPuedeConsultarLaNotaDeOtraPersona() {
        UUID usuarioId = UUID.randomUUID();
        UUID citaId = UUID.randomUUID();
        CitaMedicaEntidadJpa cita = cita(citaId, UUID.randomUUID(), EstadoCita.CONFIRMADA);
        cita.setPacienteId(UUID.randomUUID());
        SpringDataCitaRepositorio citaRepo = mock(SpringDataCitaRepositorio.class);
        SpringDataNotaMedicaRepositorio notaRepo = mock(SpringDataNotaMedicaRepositorio.class);
        SpringDataMedicoRepositorio medicoRepo = mock(SpringDataMedicoRepositorio.class);
        when(citaRepo.findById(citaId)).thenReturn(Optional.of(cita));
        ConsultaClinicaControlador controlador = controlador(citaRepo, notaRepo, medicoRepo);

        assertThrows(ReglaNegocioExcepcion.class,
                () -> controlador.obtenerNotaMedica(citaId, autenticacion(usuarioId, "ROLE_PACIENTE")));

        verify(notaRepo, never()).findByCitaId(citaId);
    }

    @Test
    void agendaDevuelveCitasDetalladasConNotasYOrdenaFuturasAntesQuePasadas() {
        UUID usuarioId = UUID.randomUUID();
        UUID pacienteId = UUID.randomUUID();
        UUID medicoId = UUID.randomUUID();
        UUID citaHoyId = UUID.randomUUID();
        UUID citaMananaId = UUID.randomUUID();
        UUID citaPasadaRecienteId = UUID.randomUUID();
        UUID citaPasadaAntiguaId = UUID.randomUUID();
        LocalDate hoy = LocalDate.now();

        CitaMedicaEntidadJpa citaHoy = cita(citaHoyId, medicoId, EstadoCita.CONFIRMADA);
        citaHoy.setPacienteId(pacienteId);
        citaHoy.setFechaCita(hoy);
        citaHoy.setHoraInicio(LocalTime.of(11, 0));
        citaHoy.setHoraFin(LocalTime.of(11, 30));
        citaHoy.setEsTelemedicina(true);
        citaHoy.setSalaIniciada(true);
        citaHoy.setTipoCobertura(TipoCobertura.PARTICULAR);
        citaHoy.setPrecioFinal(new BigDecimal("80.00"));
        citaHoy.setEnlaceReunion("https://meet.test/cita-hoy");

        CitaMedicaEntidadJpa citaManana = cita(citaMananaId, medicoId, EstadoCita.CONFIRMADA);
        citaManana.setPacienteId(pacienteId);
        citaManana.setFechaCita(hoy.plusDays(1));
        citaManana.setHoraInicio(LocalTime.of(9, 0));
        citaManana.setHoraFin(LocalTime.of(9, 30));
        citaManana.setTipoCobertura(TipoCobertura.PARTICULAR);
        citaManana.setPrecioFinal(new BigDecimal("80.00"));

        CitaMedicaEntidadJpa citaPasadaReciente = cita(
                citaPasadaRecienteId, medicoId, EstadoCita.COMPLETADA);
        citaPasadaReciente.setPacienteId(pacienteId);
        citaPasadaReciente.setFechaCita(hoy.minusDays(1));
        citaPasadaReciente.setHoraInicio(LocalTime.of(15, 0));
        citaPasadaReciente.setHoraFin(LocalTime.of(15, 30));
        citaPasadaReciente.setTipoCobertura(TipoCobertura.PARTICULAR);
        citaPasadaReciente.setPrecioFinal(new BigDecimal("80.00"));

        CitaMedicaEntidadJpa citaPasadaAntigua = cita(
                citaPasadaAntiguaId, medicoId, EstadoCita.COMPLETADA);
        citaPasadaAntigua.setPacienteId(pacienteId);
        citaPasadaAntigua.setFechaCita(hoy.minusDays(3));
        citaPasadaAntigua.setHoraInicio(LocalTime.of(10, 0));
        citaPasadaAntigua.setHoraFin(LocalTime.of(10, 30));
        citaPasadaAntigua.setTipoCobertura(TipoCobertura.PARTICULAR);
        citaPasadaAntigua.setPrecioFinal(new BigDecimal("80.00"));

        UsuarioEntidadJpa paciente = usuario(pacienteId, "Nombre Paciente");
        UsuarioEntidadJpa usuarioMedico = usuario(usuarioId, "Nombre Médico");
        MedicoEntidadJpa medico = new MedicoEntidadJpa();
        medico.setId(medicoId);
        medico.setUsuario(usuarioMedico);
        NotaMedicaEntidadJpa nota = new NotaMedicaEntidadJpa();
        nota.setId(UUID.randomUUID());
        nota.setCitaId(citaPasadaRecienteId);
        nota.setDiagnostico("Diagnóstico");
        nota.setReceta("Receta");

        SpringDataCitaRepositorio citaRepo = mock(SpringDataCitaRepositorio.class);
        SpringDataNotaMedicaRepositorio notaRepo = mock(SpringDataNotaMedicaRepositorio.class);
        SpringDataMedicoRepositorio medicoRepo = mock(SpringDataMedicoRepositorio.class);
        SpringDataUsuarioRepositorio usuarioRepo = mock(SpringDataUsuarioRepositorio.class);
        when(medicoRepo.findByUsuarioId(usuarioId)).thenReturn(Optional.of(medico));
        when(citaRepo.findByMedicoIdOrderByFechaCitaAscHoraInicioAsc(medicoId))
                .thenReturn(List.of(citaPasadaAntigua, citaManana, citaHoy, citaPasadaReciente));
        when(usuarioRepo.findAllById(List.of(pacienteId))).thenReturn(List.of(paciente));
        when(medicoRepo.findAllById(List.of(medicoId))).thenReturn(List.of(medico));
        when(notaRepo.findAllByCitaIdIn(List.of(
                citaHoyId, citaMananaId, citaPasadaRecienteId, citaPasadaAntiguaId)))
                .thenReturn(List.of(nota));
        ConsultaClinicaControlador controlador = new ConsultaClinicaControlador(
                citaRepo,
                mock(CitaRepositorioPuerto.class),
                notaRepo,
                medicoRepo,
                usuarioRepo);

        List<ConsultaClinicaControlador.CitaDetalladaDto> resultado =
                controlador.obtenerAgendaMedico(autenticacion(usuarioId, "ROLE_MEDICO"), null)
                        .getBody();

        assertEquals(List.of(citaHoyId, citaMananaId, citaPasadaRecienteId, citaPasadaAntiguaId),
                resultado.stream().map(ConsultaClinicaControlador.CitaDetalladaDto::id).toList());
        ConsultaClinicaControlador.CitaDetalladaDto dtoHoy = resultado.get(0);
        assertEquals("Nombre Paciente", dtoHoy.nombrePaciente());
        assertEquals("Nombre Médico", dtoHoy.nombreMedico());
        assertTrue(dtoHoy.esTelemedicina());
        assertTrue(dtoHoy.salaIniciada());
        assertEquals("Diagnóstico", resultado.get(2).diagnostico());
        assertEquals("Receta", resultado.get(2).receta());
        assertFalse(resultado.get(1).salaIniciada());
    }

    @Test
    void agendaFiltraDesdeLaFechaSolicitada() {
        UUID usuarioId = UUID.randomUUID();
        UUID medicoId = UUID.randomUUID();
        LocalDate desdeFecha = LocalDate.now().plusDays(2);
        SpringDataCitaRepositorio citaRepo = mock(SpringDataCitaRepositorio.class);
        SpringDataNotaMedicaRepositorio notaRepo = mock(SpringDataNotaMedicaRepositorio.class);
        SpringDataMedicoRepositorio medicoRepo = mock(SpringDataMedicoRepositorio.class);
        SpringDataUsuarioRepositorio usuarioRepo = mock(SpringDataUsuarioRepositorio.class);
        MedicoEntidadJpa medico = new MedicoEntidadJpa();
        medico.setId(medicoId);
        when(medicoRepo.findByUsuarioId(usuarioId)).thenReturn(Optional.of(medico));
        when(citaRepo.findByMedicoIdAndFechaCitaGreaterThanEqualOrderByFechaCitaAscHoraInicioAsc(
                medicoId, desdeFecha)).thenReturn(List.of());
        ConsultaClinicaControlador controlador = new ConsultaClinicaControlador(
                citaRepo, mock(CitaRepositorioPuerto.class), notaRepo, medicoRepo, usuarioRepo);

        assertTrue(controlador.obtenerAgendaMedico(
                autenticacion(usuarioId, "ROLE_MEDICO"), desdeFecha).getBody().isEmpty());
        verify(citaRepo).findByMedicoIdAndFechaCitaGreaterThanEqualOrderByFechaCitaAscHoraInicioAsc(
                medicoId, desdeFecha);
    }

    @Test
    void agendaSinFechaDevuelveListaVaciaYBuscaElMedicoPorUsuarioAutenticado() {
        UUID usuarioId = UUID.randomUUID();
        UUID medicoId = UUID.randomUUID();
        MedicoEntidadJpa medico = new MedicoEntidadJpa();
        medico.setId(medicoId);
        SpringDataMedicoRepositorio medicoRepo = mock(SpringDataMedicoRepositorio.class);
        SpringDataCitaRepositorio citaRepo = mock(SpringDataCitaRepositorio.class);
        when(medicoRepo.findByUsuarioId(usuarioId)).thenReturn(Optional.of(medico));
        when(citaRepo.findByMedicoIdOrderByFechaCitaAscHoraInicioAsc(medicoId))
                .thenReturn(List.of());
        ConsultaClinicaControlador controlador = new ConsultaClinicaControlador(
                citaRepo,
                mock(CitaRepositorioPuerto.class),
                mock(SpringDataNotaMedicaRepositorio.class),
                medicoRepo,
                mock(SpringDataUsuarioRepositorio.class));

        var respuesta = controlador.obtenerAgendaMedico(
                autenticacion(usuarioId, "ROLE_MEDICO"), null);

        assertEquals(200, respuesta.getStatusCode().value());
        assertTrue(respuesta.getBody().isEmpty());
        verify(medicoRepo).findByUsuarioId(usuarioId);
        verify(citaRepo).findByMedicoIdOrderByFechaCitaAscHoraInicioAsc(medicoId);
    }

    @Test
    void misCitasDevuelveLosNombresYCamposOpcionalesDeLaNota() {
        UUID usuarioId = UUID.randomUUID();
        UUID medicoId = UUID.randomUUID();
        UUID citaId = UUID.randomUUID();
        CitaMedicaEntidadJpa cita = cita(citaId, medicoId, EstadoCita.CONFIRMADA);
        cita.setPacienteId(usuarioId);
        cita.setFechaCita(LocalDate.now());
        cita.setHoraInicio(LocalTime.of(10, 0));
        cita.setHoraFin(LocalTime.of(10, 30));
        cita.setTipoCobertura(TipoCobertura.PARTICULAR);
        cita.setPrecioFinal(new BigDecimal("60.00"));
        UsuarioEntidadJpa paciente = usuario(usuarioId, "Ana Paciente");
        UsuarioEntidadJpa usuarioMedico = usuario(UUID.randomUUID(), "Luis Médico");
        MedicoEntidadJpa medico = new MedicoEntidadJpa();
        medico.setId(medicoId);
        medico.setUsuario(usuarioMedico);

        SpringDataCitaRepositorio citaRepo = mock(SpringDataCitaRepositorio.class);
        SpringDataNotaMedicaRepositorio notaRepo = mock(SpringDataNotaMedicaRepositorio.class);
        SpringDataMedicoRepositorio medicoRepo = mock(SpringDataMedicoRepositorio.class);
        SpringDataUsuarioRepositorio usuarioRepo = mock(SpringDataUsuarioRepositorio.class);
        when(citaRepo.findByPacienteIdOrderByFechaCitaDescHoraInicioDesc(usuarioId))
                .thenReturn(List.of(cita));
        when(usuarioRepo.findAllById(List.of(usuarioId))).thenReturn(List.of(paciente));
        when(medicoRepo.findAllById(List.of(medicoId))).thenReturn(List.of(medico));
        when(notaRepo.findAllByCitaIdIn(List.of(citaId))).thenReturn(List.of());
        ConsultaClinicaControlador controlador = new ConsultaClinicaControlador(
                citaRepo,
                mock(CitaRepositorioPuerto.class),
                notaRepo,
                medicoRepo,
                usuarioRepo);

        ConsultaClinicaControlador.CitaDetalladaDto dto =
                controlador.listarMisCitas(autenticacion(usuarioId, "ROLE_PACIENTE"))
                        .getBody().get(0);

        assertEquals("Ana Paciente", dto.nombrePaciente());
        assertEquals("Luis Médico", dto.nombreMedico());
        assertEquals(citaId, dto.id());
        assertNull(dto.diagnostico());
        assertNull(dto.receta());
    }

    @Test
    void iniciarTeleconsultaGuardaLaMarcaYDevuelveElEnlace() {
        UUID usuarioId = UUID.randomUUID();
        UUID medicoId = UUID.randomUUID();
        UUID citaId = UUID.randomUUID();
        CitaMedica cita = citaDominio(citaId, medicoId, true);
        CitaRepositorioPuerto citaPuerto = mock(CitaRepositorioPuerto.class);
        SpringDataMedicoRepositorio medicoRepo = mock(SpringDataMedicoRepositorio.class);
        MedicoEntidadJpa medico = new MedicoEntidadJpa();
        medico.setId(medicoId);
        when(citaPuerto.buscarPorId(citaId)).thenReturn(Optional.of(cita));
        when(citaPuerto.guardar(cita)).thenReturn(cita);
        when(medicoRepo.findByUsuarioId(usuarioId)).thenReturn(Optional.of(medico));
        ConsultaClinicaControlador controlador = new ConsultaClinicaControlador(
                mock(SpringDataCitaRepositorio.class),
                citaPuerto,
                mock(SpringDataNotaMedicaRepositorio.class),
                medicoRepo,
                mock(SpringDataUsuarioRepositorio.class));

        ConsultaClinicaControlador.RespuestaInicioTeleconsulta respuesta =
                controlador.iniciarTeleconsulta(citaId, autenticacion(usuarioId, "ROLE_MEDICO"))
                        .getBody();

        assertTrue(cita.isSalaIniciada());
        assertEquals("https://meet.test/teleconsulta", respuesta.enlaceReunion());
        assertEquals("Teleconsulta iniciada correctamente.", respuesta.mensaje());
        verify(citaPuerto).guardar(cita);
    }

    @Test
    void iniciarTeleconsultaRechazaCitasDeOtroMedicoYPresenciales() {
        UUID usuarioId = UUID.randomUUID();
        UUID medicoId = UUID.randomUUID();
        UUID otroMedicoId = UUID.randomUUID();
        UUID citaId = UUID.randomUUID();
        CitaMedica citaDeOtroMedico = citaDominio(citaId, otroMedicoId, true);
        CitaRepositorioPuerto citaPuerto = mock(CitaRepositorioPuerto.class);
        SpringDataMedicoRepositorio medicoRepo = mock(SpringDataMedicoRepositorio.class);
        MedicoEntidadJpa medico = new MedicoEntidadJpa();
        medico.setId(medicoId);
        when(citaPuerto.buscarPorId(citaId)).thenReturn(Optional.of(citaDeOtroMedico));
        when(medicoRepo.findByUsuarioId(usuarioId)).thenReturn(Optional.of(medico));
        ConsultaClinicaControlador controlador = new ConsultaClinicaControlador(
                mock(SpringDataCitaRepositorio.class),
                citaPuerto,
                mock(SpringDataNotaMedicaRepositorio.class),
                medicoRepo,
                mock(SpringDataUsuarioRepositorio.class));

        assertThrows(ReglaNegocioExcepcion.class, () -> controlador.iniciarTeleconsulta(
                citaId, autenticacion(usuarioId, "ROLE_MEDICO")));
        verify(citaPuerto, never()).guardar(citaDeOtroMedico);

        CitaMedica citaPresencial = citaDominio(citaId, medicoId, false);
        when(citaPuerto.buscarPorId(citaId)).thenReturn(Optional.of(citaPresencial));
        assertThrows(ReglaNegocioExcepcion.class, () -> controlador.iniciarTeleconsulta(
                citaId, autenticacion(usuarioId, "ROLE_MEDICO")));
        verify(citaPuerto, never()).guardar(citaPresencial);
    }

    private ConsultaClinicaControlador controlador(
            SpringDataCitaRepositorio citaRepo,
            SpringDataNotaMedicaRepositorio notaRepo,
            SpringDataMedicoRepositorio medicoRepo) {
        return new ConsultaClinicaControlador(
                citaRepo,
                mock(CitaRepositorioPuerto.class),
                notaRepo,
                medicoRepo,
                mock(SpringDataUsuarioRepositorio.class));
    }

    private CitaMedicaEntidadJpa cita(UUID citaId, UUID medicoId, EstadoCita estado) {
        CitaMedicaEntidadJpa cita = new CitaMedicaEntidadJpa();
        cita.setId(citaId);
        cita.setMedicoId(medicoId);
        cita.setPacienteId(UUID.randomUUID());
        cita.setEstado(estado);
        return cita;
    }

    private UsuarioEntidadJpa usuario(UUID id, String nombre) {
        UsuarioEntidadJpa usuario = new UsuarioEntidadJpa();
        usuario.setId(id);
        usuario.setNombreCompleto(nombre);
        return usuario;
    }

    private CitaMedica citaDominio(UUID citaId, UUID medicoId, boolean esTelemedicina) {
        return new CitaMedica(
                citaId,
                UUID.randomUUID(),
                medicoId,
                LocalDate.now(),
                LocalTime.of(9, 0),
                LocalTime.of(9, 30),
                esTelemedicina,
                TipoCobertura.PARTICULAR,
                new BigDecimal("80.00"),
                EstadoCita.CONFIRMADA,
                esTelemedicina ? "https://meet.test/teleconsulta" : null);
    }

    private UsernamePasswordAuthenticationToken autenticacion(UUID usuarioId, String rol) {
        return new UsernamePasswordAuthenticationToken(
                usuarioId.toString(), null, List.of(new SimpleGrantedAuthority(rol)));
    }
}
