package com.medpulse.infraestructura.configuracion;

import com.medpulse.dominio.puerto.salida.TokenRevocadoPuerto;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.ExpiredJwtException;
import io.jsonwebtoken.JwtException;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.List;

@Component
public class FiltroAutenticacionJwt extends OncePerRequestFilter {

    private static final Logger LOGGER = LoggerFactory.getLogger(FiltroAutenticacionJwt.class);
    private final ProveedorJwt proveedorJwt;
    private final TokenRevocadoPuerto tokenRevocadoPuerto;

    public FiltroAutenticacionJwt(ProveedorJwt proveedorJwt, TokenRevocadoPuerto tokenRevocadoPuerto) {
        this.proveedorJwt = proveedorJwt;
        this.tokenRevocadoPuerto = tokenRevocadoPuerto;
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        String path = request.getRequestURI();
        String method = request.getMethod();

        return ("GET".equalsIgnoreCase(method) && path.startsWith("/api/v1/medicos"))
                || path.equals("/api/v1/autenticacion/login")
                || path.equals("/api/v1/autenticacion/registrar")
                || path.equals("/api/v1/autenticacion/refrescar")
                || path.equals("/api/v1/autenticacion/olvide-contrasena")
                || path.equals("/api/v1/autenticacion/restablecer-contrasena")
                || path.equals("/api/v1/autenticacion/revocar");
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain filterChain)
            throws ServletException, IOException {
        String token = obtenerCookie(request, "tokenAcceso");

        if (token == null) {
            String encabezado = request.getHeader("Authorization");
            if (encabezado != null && encabezado.startsWith("Bearer ")) {
                token = encabezado.substring(7);
            }
        }

        if (token == null) {
            LOGGER.warn("Sin cookie tokenAcceso ni header Bearer en {}", request.getRequestURI());
            filterChain.doFilter(request, response);
            return;
        }

        Claims claims = null;
        try {
            claims = proveedorJwt.obtenerClaims(token);
        } catch (ExpiredJwtException e) {
            LOGGER.warn("Token expirado en {}", request.getRequestURI());
            SecurityContextHolder.clearContext();
        } catch (JwtException | IllegalArgumentException e) {
            LOGGER.warn("Token inválido en {}", request.getRequestURI());
            SecurityContextHolder.clearContext();
        }

        if (claims != null) {
            try {
                String jti = claims.getId();
                String tipo = claims.get("tipo", String.class);

                if (!"ACCESO".equals(tipo)) {
                    LOGGER.warn("Tipo de token inválido: {}", tipo);
                    SecurityContextHolder.clearContext();
                } else if (tokenRevocadoPuerto.estaRevocado(jti)) {
                    LOGGER.warn("Token revocado en Redis (jti: {})", jti);
                    SecurityContextHolder.clearContext();
                } else {
                    String usuarioId = claims.get("usuarioId", String.class);
                    String rol = claims.get("rol", String.class);

                    var autoridad = new SimpleGrantedAuthority("ROLE_" + rol);
                    var autenticacion = new UsernamePasswordAuthenticationToken(usuarioId, null, List.of(autoridad));
                    SecurityContextHolder.getContext().setAuthentication(autenticacion);
                }
            } catch (RuntimeException e) {
                LOGGER.error("Error al validar la revocación del token en Redis", e);
                SecurityContextHolder.clearContext();
            }
        }

        filterChain.doFilter(request, response);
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
}