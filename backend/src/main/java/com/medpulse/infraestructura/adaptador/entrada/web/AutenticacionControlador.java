package com.medpulse.infraestructura.adaptador.entrada.web;

import com.medpulse.aplicacion.dto.RespuestaTokens;
import com.medpulse.dominio.excepcion.ReglaNegocioExcepcion;
import com.medpulse.dominio.modelo.RolUsuario;
import com.medpulse.dominio.puerto.salida.TokenRevocadoPuerto;
import com.medpulse.infraestructura.adaptador.salida.persistencia.entidad.UsuarioEntidadJpa;
import com.medpulse.infraestructura.adaptador.salida.persistencia.repositorio.SpringDataUsuarioRepositorio;
import com.medpulse.infraestructura.configuracion.ProveedorJwt;
import io.jsonwebtoken.Claims;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/autenticacion")
public class AutenticacionControlador {

    private final SpringDataUsuarioRepositorio usuarioRepo;
    private final PasswordEncoder passwordEncoder;
    private final ProveedorJwt proveedorJwt;
    private final TokenRevocadoPuerto tokenRevocadoPuerto;
    private final StringRedisTemplate redisTemplate;

    public AutenticacionControlador(SpringDataUsuarioRepositorio usuarioRepo, PasswordEncoder passwordEncoder, ProveedorJwt proveedorJwt, TokenRevocadoPuerto tokenRevocadoPuerto, StringRedisTemplate redisTemplate) {
        this.usuarioRepo = usuarioRepo;
        this.passwordEncoder = passwordEncoder;
        this.proveedorJwt = proveedorJwt;
        this.tokenRevocadoPuerto = tokenRevocadoPuerto;
        this.redisTemplate = redisTemplate;
    }

    public record SolicitudRegistro(String correo, String contrasena, String nombreCompleto) {}
    public record SolicitudLogin(String correo, String contrasena) {}
    public record SolicitudRefresco(String tokenRefresco) {}
    public record SolicitudOlvideContrasena(String correo) {}
    public record SolicitudRestablecerContrasena(String token, String nuevaContrasena) {}
    public record SolicitudCambioContrasena(String contrasenaActual, String nuevaContrasena) {}

    @PostMapping("/registrar")
    public ResponseEntity<RespuestaTokens> registrar(@RequestBody SolicitudRegistro solicitud) {
        if (usuarioRepo.existsByCorreo(solicitud.correo())) {
            throw new ReglaNegocioExcepcion("El correo ya está registrado.");
        }
        UsuarioEntidadJpa usuario = new UsuarioEntidadJpa();
        usuario.setId(UUID.randomUUID());
        usuario.setCorreo(solicitud.correo());
        usuario.setContrasenaHash(passwordEncoder.encode(solicitud.contrasena()));
        usuario.setNombreCompleto(solicitud.nombreCompleto());
        usuario.setRol(RolUsuario.PACIENTE);
        usuarioRepo.save(usuario);

        return ResponseEntity.ok(emitirParTokens(usuario));
    }

    @PostMapping("/login")
    public ResponseEntity<RespuestaTokens> login(@RequestBody SolicitudLogin solicitud) {
        UsuarioEntidadJpa usuario = usuarioRepo.findByCorreo(solicitud.correo())
                .orElseThrow(() -> new ReglaNegocioExcepcion("Credenciales inválidas."));

        if (!passwordEncoder.matches(solicitud.contrasena(), usuario.getContrasenaHash())) {
            throw new ReglaNegocioExcepcion("Credenciales inválidas.");
        }
        return ResponseEntity.ok(emitirParTokens(usuario));
    }

    @PostMapping("/refrescar")
    public ResponseEntity<RespuestaTokens> refrescar(@RequestBody SolicitudRefresco solicitud) {
        Claims claims = proveedorJwt.obtenerClaims(solicitud.tokenRefresco());
        String jti = claims.getId();
        String tipo = claims.get("tipo", String.class);

        if (!"REFRESCO".equals(tipo) || tokenRevocadoPuerto.estaRevocado(jti)) {
            throw new ReglaNegocioExcepcion("Refresh token inválido o revocado.");
        }

        // Rotación de Refresh Token: revocamos el anterior en Redis
        tokenRevocadoPuerto.revocarToken(jti, proveedorJwt.obtenerSegundosRestantes(claims));

        UUID usuarioId = UUID.fromString(claims.get("usuarioId", String.class));
        UsuarioEntidadJpa usuario = usuarioRepo.findById(usuarioId)
                .orElseThrow(() -> new ReglaNegocioExcepcion("Usuario no encontrado."));

        return ResponseEntity.ok(emitirParTokens(usuario));
    }

    @PostMapping("/revocar")
    public ResponseEntity<Map<String, String>> revocar(
            @RequestHeader(value = "Authorization", required = false) String encabezadoAcceso,
            @RequestBody(required = false) SolicitudRefresco solicitudRefresco) {

        if (encabezadoAcceso != null && encabezadoAcceso.startsWith("Bearer ")) {
            Claims claimsAcceso = proveedorJwt.obtenerClaims(encabezadoAcceso.substring(7));
            tokenRevocadoPuerto.revocarToken(claimsAcceso.getId(), proveedorJwt.obtenerSegundosRestantes(claimsAcceso));
        }
        if (solicitudRefresco != null && solicitudRefresco.tokenRefresco() != null) {
            Claims claimsRefresco = proveedorJwt.obtenerClaims(solicitudRefresco.tokenRefresco());
            tokenRevocadoPuerto.revocarToken(claimsRefresco.getId(), proveedorJwt.obtenerSegundosRestantes(claimsRefresco));
        }
        return ResponseEntity.ok(Map.of("mensaje", "Tokens revocados exitosamente en Redis."));
    }
    @PostMapping("/olvide-contrasena")
    public ResponseEntity<Map<String, String>> olvideContrasena(@RequestBody SolicitudOlvideContrasena solicitud){
        usuarioRepo.findByCorreo(solicitud.correo()).ifPresent(usuario -> {
            String tokenReset = UUID.randomUUID().toString();
            redisTemplate.opsForValue().set("reset_pass:" + tokenReset, usuario.getId().toString(),java.time.Duration.ofMinutes(15));
            System.out.println(">>> TOKEN DE RECUPERACIÓN PARA " + usuario.getCorreo() + ": " + tokenReset);
        });
        return ResponseEntity.ok(Map.of("mensaje","Si el correo exite, enviaremos instrucciones para restablecer la contraseña."));
    }
    @PostMapping("/restablecer-contrasena")
    public ResponseEntity<Map<String, String>> restablecerContrasena(@RequestBody SolicitudRestablecerContrasena solicitud){
        String claveRedis = "reset_pass:" + solicitud.token();
        String usuarioIdStr = redisTemplate.opsForValue().get(claveRedis);
        if (usuarioIdStr == null) {
            throw new ReglaNegocioExcepcion("El enlace o token de recuperación es inválido o ha expirado.");
        }
        UsuarioEntidadJpa usuario = usuarioRepo.findById(UUID.fromString(usuarioIdStr)).orElseThrow(() -> new ReglaNegocioExcepcion("Usuario no encontrado."));
        usuario.setContrasenaHash(passwordEncoder.encode(solicitud.nuevaContrasena()));
        usuarioRepo.save(usuario);
        redisTemplate.delete(claveRedis);

        return ResponseEntity.ok(Map.of("mensaje", "Contraseña actualizada correctamente. Ya puedes iniciar sesión."));
    }
    @PatchMapping("/cambiar-contrasena")
    public ResponseEntity<Map<String, String>> cambiarContrasena(@RequestBody SolicitudCambioContrasena solicitud, Authentication auth){
        UUID usuarioId = UUID.fromString(auth.getName());
        UsuarioEntidadJpa usuario = usuarioRepo.findById(usuarioId).orElseThrow(() -> new ReglaNegocioExcepcion("Usuario no encontrado."));

        if (!passwordEncoder.matches(solicitud.contrasenaActual(), usuario.getContrasenaHash())) {throw new ReglaNegocioExcepcion("La contraseña actual es incorrecta.");}
        usuario.setContrasenaHash((passwordEncoder.encode(solicitud.nuevaContrasena())));
        usuarioRepo.save(usuario);

        return ResponseEntity.ok(Map.of("mensaje","Contraseña actualizada exitosamente."));
    }

    private RespuestaTokens emitirParTokens(UsuarioEntidadJpa usuario) {
        String acceso = proveedorJwt.generarTokenAcceso(usuario.getId(), usuario.getCorreo(), usuario.getRol().name());
        String refresco = proveedorJwt.generarTokenRefresco(usuario.getId(), usuario.getCorreo(), usuario.getRol().name());
        return new RespuestaTokens(acceso, refresco, "Bearer", 900);
    }
}