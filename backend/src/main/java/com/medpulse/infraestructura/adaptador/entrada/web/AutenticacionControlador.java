package com.medpulse.infraestructura.adaptador.entrada.web;

import com.medpulse.aplicacion.dto.RespuestaAutenticacion;
import com.medpulse.dominio.excepcion.ReglaNegocioExcepcion;
import com.medpulse.dominio.modelo.RolUsuario;
import com.medpulse.dominio.puerto.salida.TokenRevocadoPuerto;
import com.medpulse.infraestructura.adaptador.salida.persistencia.entidad.UsuarioEntidadJpa;
import com.medpulse.infraestructura.adaptador.salida.persistencia.repositorio.SpringDataUsuarioRepositorio;
import com.medpulse.infraestructura.configuracion.ProveedorJwt;
import io.jsonwebtoken.Claims;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseCookie;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.time.Duration;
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
    private final boolean cookiesSeguras;
    private final long expiracionAccesoMs;
    private final long expiracionRefrescoMs;

    public AutenticacionControlador(
            SpringDataUsuarioRepositorio usuarioRepo,
            PasswordEncoder passwordEncoder,
            ProveedorJwt proveedorJwt,
            TokenRevocadoPuerto tokenRevocadoPuerto,
            StringRedisTemplate redisTemplate,
            @Value("${seguridad.cookies.secure:false}") boolean cookiesSeguras,
            @Value("${seguridad.jwt.expiracion-acceso-ms}") long expiracionAccesoMs,
            @Value("${seguridad.jwt.expiracion-refresco-ms}") long expiracionRefrescoMs) {
        this.usuarioRepo = usuarioRepo;
        this.passwordEncoder = passwordEncoder;
        this.proveedorJwt = proveedorJwt;
        this.tokenRevocadoPuerto = tokenRevocadoPuerto;
        this.redisTemplate = redisTemplate;
        this.cookiesSeguras = cookiesSeguras;
        this.expiracionAccesoMs = expiracionAccesoMs;
        this.expiracionRefrescoMs = expiracionRefrescoMs;
    }

    public record SolicitudRegistro(String correo, String contrasena, String nombreCompleto) {}
    public record SolicitudLogin(String correo, String contrasena) {}
    public record SolicitudOlvideContrasena(String correo) {}
    public record SolicitudRestablecerContrasena(String token, String nuevaContrasena) {}
    public record SolicitudCambioContrasena(String contrasenaActual, String nuevaContrasena) {}
    public record ResumenSesion(UUID id, String nombreCompleto, String correo, String rol, boolean activo) {}

    @PostMapping("/registrar")
    public ResponseEntity<RespuestaAutenticacion> registrar(@RequestBody SolicitudRegistro solicitud) {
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

        return respuestaAutenticada(usuario);
    }

    @PostMapping("/login")
    public ResponseEntity<RespuestaAutenticacion> login(@RequestBody SolicitudLogin solicitud) {
        UsuarioEntidadJpa usuario = usuarioRepo.findByCorreo(solicitud.correo())
                .orElseThrow(() -> new ReglaNegocioExcepcion("Credenciales inválidas."));

        if (!usuario.isActivo()) {
            throw new ReglaNegocioExcepcion("La cuenta está desactivada.");
        }
        if (!passwordEncoder.matches(solicitud.contrasena(), usuario.getContrasenaHash())) {
            throw new ReglaNegocioExcepcion("Credenciales inválidas.");
        }
        return respuestaAutenticada(usuario);
    }

    @GetMapping("/me")
    public ResponseEntity<ResumenSesion> obtenerSesionActual(Authentication auth) {
        UUID usuarioId = UUID.fromString(auth.getName());
        UsuarioEntidadJpa usuario = usuarioRepo.findById(usuarioId)
                .orElseThrow(() -> new ReglaNegocioExcepcion("Usuario no encontrado."));
        return ResponseEntity.ok(new ResumenSesion(
                usuario.getId(),
                usuario.getNombreCompleto(),
                usuario.getCorreo(),
                usuario.getRol().name(),
                usuario.isActivo()
        ));
    }

    @PostMapping("/refrescar")
    public ResponseEntity<RespuestaAutenticacion> refrescar(HttpServletRequest request) {
        String tokenRefresco = obtenerCookie(request, "tokenRefresco");
        if (tokenRefresco == null) {
            throw new ReglaNegocioExcepcion("No hay un token de refresco disponible.");
        }
        Claims claims = proveedorJwt.obtenerClaims(tokenRefresco);
        String jti = claims.getId();
        String tipo = claims.get("tipo", String.class);

        if (!"REFRESCO".equals(tipo) || tokenRevocadoPuerto.estaRevocado(jti)) {
            throw new ReglaNegocioExcepcion("Refresh token inválido o revocado.");
        }

        UUID usuarioId = UUID.fromString(claims.get("usuarioId", String.class));
        UsuarioEntidadJpa usuario = usuarioRepo.findById(usuarioId)
                .orElseThrow(() -> new ReglaNegocioExcepcion("Usuario no encontrado."));
        if (!usuario.isActivo()) {
            throw new ReglaNegocioExcepcion("La cuenta está desactivada.");
        }

        // Rotación de Refresh Token: revocamos el anterior en Redis
        tokenRevocadoPuerto.revocarToken(jti, proveedorJwt.obtenerSegundosRestantes(claims));

        return respuestaAutenticada(usuario);
    }

    @PostMapping("/revocar")
    public ResponseEntity<Map<String, String>> revocar(HttpServletRequest request) {
        revocarToken(obtenerCookie(request, "tokenAcceso"));
        revocarToken(obtenerCookie(request, "tokenRefresco"));

        return ResponseEntity.ok()
                .header(HttpHeaders.SET_COOKIE, crearCookie("tokenAcceso", "", Duration.ZERO).toString())
                .header(HttpHeaders.SET_COOKIE, crearCookie("tokenRefresco", "", Duration.ZERO).toString())
                .body(Map.of("mensaje", "Tokens revocados exitosamente en Redis."));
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

    private ResponseEntity<RespuestaAutenticacion> respuestaAutenticada(UsuarioEntidadJpa usuario) {
        String acceso = proveedorJwt.generarTokenAcceso(usuario.getId(), usuario.getCorreo(), usuario.getRol().name());
        String refresco = proveedorJwt.generarTokenRefresco(usuario.getId(), usuario.getCorreo(), usuario.getRol().name());
        return ResponseEntity.ok()
                .header(HttpHeaders.SET_COOKIE, crearCookie("tokenAcceso", acceso, Duration.ofMillis(expiracionAccesoMs)).toString())
                .header(HttpHeaders.SET_COOKIE, crearCookie("tokenRefresco", refresco, Duration.ofMillis(expiracionRefrescoMs)).toString())
                .body(new RespuestaAutenticacion(usuario.getId().toString(), usuario.getCorreo(), usuario.getRol().name()));
    }

    private ResponseCookie crearCookie(String nombre, String valor, Duration duracion) {
        return ResponseCookie.from(nombre, valor)
                .httpOnly(true)
                .secure(cookiesSeguras)
                .path("/")
                .sameSite("Lax")
                .maxAge(duracion)
                .build();
    }

    private String obtenerCookie(HttpServletRequest request, String nombre) {
        Cookie[] cookies = request.getCookies();
        if (cookies == null) {
            return null;
        }
        for (Cookie cookie : cookies) {
            if (nombre.equals(cookie.getName())) {
                return cookie.getValue();
            }
        }
        return null;
    }

    private void revocarToken(String token) {
        if (token != null && !token.isBlank()) {
            Claims claims = proveedorJwt.obtenerClaims(token);
            tokenRevocadoPuerto.revocarToken(claims.getId(), proveedorJwt.obtenerSegundosRestantes(claims));
        }
    }
}