package com.medpulse.dominio.puerto.salida;

public interface TokenRevocadoPuerto {
    void revocarToken(String tokenId, long segundosRestantesVida);
    boolean estaRevocado(String tokenId);
}
