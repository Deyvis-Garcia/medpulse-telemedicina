package com.medpulse.aplicacion.caso_uso;

import com.medpulse.aplicacion.dto.ComandoReservarCita;
import com.medpulse.aplicacion.dto.RespuestaCita;
import com.medpulse.dominio.excepcion.HorarioBloqueadoExcepcion;
import com.medpulse.dominio.excepcion.ReglaNegocioExcepcion;
import com.medpulse.dominio.modelo.CitaMedica;
import com.medpulse.dominio.modelo.EstadoCita;
import com.medpulse.dominio.puerto.entrada.ReservarCitaCasoUso;
import com.medpulse.dominio.puerto.salida.BloqueoHorarioPuerto;
import com.medpulse.dominio.puerto.salida.CitaRepositorioPuerto;
import com.medpulse.dominio.servicio.EstrategiaTarifa;
import com.medpulse.dominio.servicio.FabricaEstrategiaTarifa;

import java.math.BigDecimal;
import java.time.LocalTime;
import java.util.UUID;

public class ReservarCitaServicio implements ReservarCitaCasoUso {

    private static final long TIEMPO_BLOQUEO_SEGUNDOS = 300L; // 5 minutos
    private final CitaRepositorioPuerto citaRepositorio;
    private final BloqueoHorarioPuerto bloqueoHorario;
    private final FabricaEstrategiaTarifa fabricaTarifa;
    public ReservarCitaServicio(CitaRepositorioPuerto citaRepositorio, BloqueoHorarioPuerto bloqueoHorario, FabricaEstrategiaTarifa fabricaTarifa) {
        this.citaRepositorio = citaRepositorio;
        this.bloqueoHorario = bloqueoHorario;
        this.fabricaTarifa = fabricaTarifa;
    }
    @Override
    public RespuestaCita ejecutarReserva(ComandoReservarCita comando) {
        boolean bloqueoAdquirido = bloqueoHorario.intentarBloquearHorario(comando.medicoId(), comando.fechaCita(), comando.horaInicio(), comando.pacienteId(), TIEMPO_BLOQUEO_SEGUNDOS);
        if (!bloqueoAdquirido) {
            throw new HorarioBloqueadoExcepcion("El horario seleccionado está siendo reservado por otro paciente en este momento.");
        }
        try{
            if (citaRepositorio.existeCitaActivaEnHorario(comando.medicoId(), comando.fechaCita(), comando.horaInicio())){
                throw new ReglaNegocioExcepcion("El médico ya tiene una cita confirmada en ese horario.");
            }
            BigDecimal tarifaBase = citaRepositorio.obtenerTarifaBasePorMedico(comando.medicoId());
            EstrategiaTarifa estrategia = fabricaTarifa.obtenerEstrategia(comando.tipoCobertura());
            BigDecimal precioFinal = estrategia.calcularTarifaFinal(tarifaBase);

            UUID nuevaCitaId = UUID.randomUUID();
            LocalTime horaFin = comando.horaInicio().plusMinutes(comando.duracionMinutos());
            String enlaceReunion = comando.esTelemedicina() ? "https://meet.jit.si/medpulse-consulta-" + nuevaCitaId : null;

            CitaMedica nuevaCita = new CitaMedica(nuevaCitaId, comando.pacienteId(), comando.medicoId(), comando.fechaCita(), comando.horaInicio(), horaFin, comando.esTelemedicina(), comando.tipoCobertura(), precioFinal, EstadoCita.CONFIRMADA, enlaceReunion);

            CitaMedica citaGuardada = citaRepositorio.guardar(nuevaCita);

            return new RespuestaCita(citaGuardada.getId(), citaGuardada.getPacienteId(), citaGuardada.getMedicoId(), citaGuardada.getFechaCita(), citaGuardada.getHoraInicio(), citaGuardada.getHoraFin(), citaGuardada.isEsTelemedicina(), citaGuardada.getTipoCobertura(), citaGuardada.getPrecioFinal(), citaGuardada.getEstado(), citaGuardada.getEnlaceReunion());

        }finally {
            bloqueoHorario.liberarBloqueo(comando.medicoId(), comando.fechaCita(), comando.horaInicio());
        }
    }
}
