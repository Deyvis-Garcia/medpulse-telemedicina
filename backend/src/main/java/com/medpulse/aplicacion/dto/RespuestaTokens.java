package com.medpulse.aplicacion.dto;

public record RespuestaTokens(
        String tokenAcceso,
        String tokenRefresco,
        String tipoToken,
        long expiraEnSegundos
) {}