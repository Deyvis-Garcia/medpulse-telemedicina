package com.medpulse.dominio.puerto.entrada;

import com.medpulse.aplicacion.dto.ComandoReservarCita;
import com.medpulse.aplicacion.dto.RespuestaCita;

public interface ReservarCitaCasoUso {
    RespuestaCita ejecutarReserva(ComandoReservarCita comando);
}