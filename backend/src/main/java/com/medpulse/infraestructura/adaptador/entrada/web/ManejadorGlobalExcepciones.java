package com.medpulse.infraestructura.adaptador.entrada.web;

import com.medpulse.dominio.excepcion.HorarioBloqueadoExcepcion;
import com.medpulse.dominio.excepcion.ReglaNegocioExcepcion;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import java.time.LocalDateTime;
import java.util.Map;

@RestControllerAdvice
public class ManejadorGlobalExcepciones {

    @ExceptionHandler(HorarioBloqueadoExcepcion.class)
    public ResponseEntity<Map<String, Object>> manejarHorarioBloqueado(HorarioBloqueadoExcepcion ex) {
        return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of(
                "timestamp", LocalDateTime.now(),
                "error", "CONFLICTO_CONCURRENCIA",
                "mensaje", ex.getMessage()
        ));
    }

    @ExceptionHandler(ReglaNegocioExcepcion.class)
    public ResponseEntity<Map<String, Object>> manejarReglaNegocio(ReglaNegocioExcepcion ex) {
        return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(Map.of(
                "timestamp", LocalDateTime.now(),
                "error", "REGLA_NEGOCIO",
                "mensaje", ex.getMessage()
        ));
    }
}

