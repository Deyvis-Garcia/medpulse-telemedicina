package com.medpulse.infraestructura.adaptador.salida.cache_redis;

import com.medpulse.dominio.puerto.salida.BloqueoHorarioPuerto;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Component;

import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.UUID;

@Component
public class RedisBloqueoHorarioAdaptador implements BloqueoHorarioPuerto {
    private final StringRedisTemplate redisTemplate;

    public RedisBloqueoHorarioAdaptador(StringRedisTemplate redisTemplate) {this.redisTemplate = redisTemplate;}

    @Override
    public boolean intentarBloquearHorario(UUID medicoId, LocalDate fecha, LocalTime horaInicio, UUID pacienteId, long segundosExpiracion){
        String clave = construirClave(medicoId, fecha, horaInicio);
        boolean bloqueado = redisTemplate.opsForValue().setIfAbsent(clave,pacienteId.toString(), Duration.ofSeconds(segundosExpiracion));
        return Boolean.TRUE.equals(bloqueado);
    }
    @Override
    public void liberarBloqueo(UUID medicoId, LocalDate fecha, LocalTime horaInicio) {
        redisTemplate.delete(construirClave(medicoId, fecha, horaInicio));
    }
    public String construirClave(UUID medicoId, LocalDate fecha, LocalTime horaInicio) {
        return String.format("bloqueo_horario:%s:%s:%s", medicoId, fecha, horaInicio);
    }
}
