package com.medpulse.infraestructura.configuracion;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.util.Date;
import java.util.UUID;

@Component
public class ProveedorJwt {

    private final SecretKey llaveSecreta;
    private final long expiracionAccesoMs;
    private final long expiracionRefrescoMs;

    public ProveedorJwt(@Value("${seguridad.jwt.clave-secreta}") String claveSecreta, @Value("${seguridad.jwt.expiracion-acceso-ms}") long expiracionAccesoMs, @Value("${seguridad.jwt.expiracion-refresco-ms}") long expiracionRefrescoMs) {
        this.llaveSecreta = Keys.hmacShaKeyFor(claveSecreta.getBytes(StandardCharsets.UTF_8));
        this.expiracionAccesoMs = expiracionAccesoMs;
        this.expiracionRefrescoMs = expiracionRefrescoMs;
    }
    public String generarTokenAcceso(UUID usuarioId, String correo, String rol){
        return construirToken(usuarioId, correo, rol, "ACCESO", expiracionAccesoMs);
    }
    public String generarTokenRefresco(UUID usuarioId, String correo, String rol){
        return construirToken(usuarioId, correo, rol, "REFRESCO", expiracionRefrescoMs);
    }
    private String construirToken(UUID usuarioId, String correo, String rol, String tipo, long duracionMs) {
        Date ahora = new Date();
        return Jwts.builder()
                .id(UUID.randomUUID().toString()) // jti único para revocación en Redis
                .subject(correo)
                .claim("usuarioId", usuarioId.toString())
                .claim("rol", rol)
                .claim("tipo", tipo)
                .issuedAt(ahora)
                .expiration(new Date(ahora.getTime() + duracionMs))
                .signWith(llaveSecreta)
                .compact();
    }
    public Claims obtenerClaims(String token) {
        return Jwts.parser().verifyWith(llaveSecreta).build().parseClaimsJws(token).getPayload();
    }
    public long obtenerSegundosRestantes(Claims claims) {
        long diferenciaMs = claims.getExpiration().getTime() - System.currentTimeMillis();
        return Math.max(0, diferenciaMs / 1000);
    }
}
