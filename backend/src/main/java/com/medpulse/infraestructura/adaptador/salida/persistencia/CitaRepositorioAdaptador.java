package com.medpulse.infraestructura.adaptador.salida.persistencia;

import com.medpulse.dominio.excepcion.ReglaNegocioExcepcion;
import com.medpulse.dominio.modelo.CitaMedica;
import com.medpulse.dominio.modelo.EstadoCita;
import com.medpulse.dominio.puerto.salida.CitaRepositorioPuerto;
import com.medpulse.infraestructura.adaptador.salida.persistencia.entidad.CitaMedicaEntidadJpa;
import com.medpulse.infraestructura.adaptador.salida.persistencia.repositorio.SpringDataCitaRepositorio;
import com.medpulse.infraestructura.adaptador.salida.persistencia.repositorio.SpringDataMedicoRepositorio;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.Optional;
import java.util.UUID;

@Component
public class CitaRepositorioAdaptador implements CitaRepositorioPuerto {

    private final SpringDataCitaRepositorio citaRepo;
    private final SpringDataMedicoRepositorio medicoRepo;

    public CitaRepositorioAdaptador(SpringDataCitaRepositorio citaRepo, SpringDataMedicoRepositorio medicoRepo) {
        this.citaRepo = citaRepo;
        this.medicoRepo = medicoRepo;
    }
    @Override
    public CitaMedica guardar(CitaMedica cita) {
        CitaMedicaEntidadJpa entidad = new CitaMedicaEntidadJpa();
        entidad.setId(cita.getId());
        entidad.setPacienteId(cita.getPacienteId());
        entidad.setMedicoId(cita.getMedicoId());
        entidad.setFechaCita(cita.getFechaCita());
        entidad.setHoraInicio(cita.getHoraInicio());
        entidad.setHoraFin(cita.getHoraFin());
        entidad.setEsTelemedicina(cita.isEsTelemedicina());
        entidad.setSalaIniciada(cita.isSalaIniciada());
        entidad.setTipoCobertura(cita.getTipoCobertura());
        entidad.setPrecioFinal(cita.getPrecioFinal());
        entidad.setEstado(cita.getEstado());
        entidad.setEnlaceReunion(cita.getEnlaceReunion());

        CitaMedicaEntidadJpa guardada = citaRepo.save(entidad);
        return aDominio(guardada);
    }
    @Override
    public Optional<CitaMedica> buscarPorId(UUID citaId) {
        return citaRepo.findById(citaId).map(this::aDominio);
    }
    @Override
    public boolean existeCitaActivaEnHorario(UUID medicoId, LocalDate fecha, LocalTime horaInicio){
        return citaRepo.existsByMedicoIdAndFechaCitaAndHoraInicioAndEstadoNot(medicoId, fecha, horaInicio, EstadoCita.CANCELADA);
    }
    @Override
    public BigDecimal obtenerTarifaBasePorMedico(UUID medicoId) {
        return medicoRepo.findById(medicoId).map(medico -> medico.getEspecialidad().getTarifaBase()).orElseThrow(() -> new ReglaNegocioExcepcion("Médico no encontrado con ID: " + medicoId));
    }
    private CitaMedica aDominio(CitaMedicaEntidadJpa e) {
        return new CitaMedica(
                e.getId(), e.getPacienteId(), e.getMedicoId(), e.getFechaCita(),
                e.getHoraInicio(), e.getHoraFin(), e.isEsTelemedicina(), e.isSalaIniciada(),
                e.getTipoCobertura(), e.getPrecioFinal(), e.getEstado(), e.getEnlaceReunion()
        );
    }
}
