package com.medpulse.dominio.excepcion;

public class HorarioBloqueadoExcepcion extends RuntimeException {
    public HorarioBloqueadoExcepcion(String mensaje) {
        super(mensaje);
    }
}