package com.medpulse.dominio;

import com.medpulse.aplicacion.caso_uso.ReservarCitaServicio;
import com.medpulse.aplicacion.dto.ComandoReservarCita;
import com.medpulse.aplicacion.dto.RespuestaCita;
import com.medpulse.dominio.excepcion.HorarioBloqueadoExcepcion;
import com.medpulse.dominio.modelo.TipoCobertura;
import com.medpulse.dominio.puerto.salida.BloqueoHorarioPuerto;
import com.medpulse.dominio.puerto.salida.CitaRepositorioPuerto;
import com.medpulse.dominio.servicio.*;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.Mockito;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class ReservarCitaServicioTest {
    private CitaRepositorioPuerto citaRepositorio;
    private BloqueoHorarioPuerto bloqueoHorario;
    private ReservarCitaServicio reservarCitaServicio;

    @BeforeEach
    void configurar() {
        citaRepositorio = Mockito.mock(CitaRepositorioPuerto.class);
        bloqueoHorario = Mockito.mock(BloqueoHorarioPuerto.class);
        FabricaEstrategiaTarifa fabrica = new FabricaEstrategiaTarifa(List.of(new TarifaParticularEstrategia(),new TarifaSeguroEstrategia(),new TarifaEmergenciaEstrategia()));
        reservarCitaServicio = new ReservarCitaServicio( citaRepositorio , bloqueoHorario, fabrica);
    }
    @Test
    void deberiaCalcularCopagoSeguroYLiberarBloqueoAlReservar(){
        UUID pacienteId = UUID.randomUUID();
        UUID medicoId = UUID.randomUUID();
        LocalDate fecha = LocalDate.now().plusDays(1);
        LocalTime hora = LocalTime.of(10,0);

        when(bloqueoHorario.intentarBloquearHorario(eq(medicoId),eq(fecha),eq(hora),eq(pacienteId),anyLong())).thenReturn(true);
        when(citaRepositorio.existeCitaActivaEnHorario(medicoId,fecha,hora)).thenReturn(false);
        when(citaRepositorio.obtenerTarifaBasePorMedico(medicoId)).thenReturn(new BigDecimal("100.00"));
        when(citaRepositorio.guardar(any())).thenAnswer(invocacion -> invocacion.getArgument(0));

        ComandoReservarCita comando = new ComandoReservarCita(pacienteId, medicoId, fecha, hora, 30, true, TipoCobertura.SEGURO_PRIVADO);
        RespuestaCita respuesta = reservarCitaServicio.ejecutarReserva(comando);

        assertEquals(new BigDecimal("30.00"), respuesta.precioFinal());
        assertNotNull(respuesta.enlaceReunion());
        verify(bloqueoHorario, times(1)).liberarBloqueo(medicoId,fecha,hora);

    }
    @Test
    void deberiaLanzarExcepcionSiHorarioEstaBloqueadoEnRedis(){
        when(bloqueoHorario.intentarBloquearHorario(any(), any(), any(), any(), anyLong())).thenReturn(false);
        ComandoReservarCita comando = new ComandoReservarCita(UUID.randomUUID(), UUID.randomUUID(), LocalDate.now().plusDays(1), LocalTime.of(10, 0), 30, false, TipoCobertura.PARTICULAR);

        assertThrows(HorarioBloqueadoExcepcion.class, () -> reservarCitaServicio.ejecutarReserva(comando));
        verify(citaRepositorio, never()).guardar(any());
    }

}
