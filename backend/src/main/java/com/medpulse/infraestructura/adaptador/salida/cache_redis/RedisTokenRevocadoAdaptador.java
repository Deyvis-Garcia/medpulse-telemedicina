package com.medpulse.infraestructura.adaptador.salida.cache_redis;

import com.medpulse.dominio.puerto.salida.TokenRevocadoPuerto;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Component;

import java.time.Duration;

@Component
public class RedisTokenRevocadoAdaptador implements TokenRevocadoPuerto {

    private final StringRedisTemplate redisTemplate;

    public RedisTokenRevocadoAdaptador(StringRedisTemplate redisTemplate) {
        this.redisTemplate = redisTemplate;
    }

    @Override
    public void revocarToken(String tokenId, long segundosRestantesVida) {
        if (segundosRestantesVida > 0) {
            redisTemplate.opsForValue().set("token_revocado:" + tokenId, "REVOCADO", Duration.ofSeconds(segundosRestantesVida));
        }
    }

    @Override
    public boolean estaRevocado(String tokenId) {
        return Boolean.TRUE.equals(redisTemplate.hasKey("token_revocado:" + tokenId));
    }
}