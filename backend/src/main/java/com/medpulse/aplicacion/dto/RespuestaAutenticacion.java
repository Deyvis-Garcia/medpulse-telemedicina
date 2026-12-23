package com.medpulse.aplicacion.dto;

public record RespuestaAutenticacion(
        String usuarioId,
        String correo,
        String rol
) {}