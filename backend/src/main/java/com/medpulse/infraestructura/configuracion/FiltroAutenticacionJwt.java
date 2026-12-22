package com.medpulse.infraestructura.configuracion;

import com.medpulse.dominio.puerto.salida.TokenRevocadoPuerto;
import io.jsonwebtoken.Claims;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.List;

@Component
public class FiltroAutenticacionJwt extends OncePerRequestFilter {

    private final ProveedorJwt proveedorJwt;
    private final TokenRevocadoPuerto tokenRevocadoPuerto;

    public FiltroAutenticacionJwt(ProveedorJwt proveedorJwt, TokenRevocadoPuerto tokenRevocadoPuerto) {
        this.proveedorJwt = proveedorJwt;
        this.tokenRevocadoPuerto = tokenRevocadoPuerto;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain filterChain)
            throws ServletException, IOException {
        String encabezado = request.getHeader("Authorization");

        if (encabezado != null && encabezado.startsWith("Bearer ")) {
            String token = encabezado.substring(7);
            try {
                Claims claims = proveedorJwt.obtenerClaims(token);
                String jti = claims.getId();
                String tipo = claims.get("tipo", String.class);

                if ("ACCESO".equals(tipo) && !tokenRevocadoPuerto.estaRevocado(jti)) {
                    String usuarioId = claims.get("usuarioId", String.class);
                    String rol = claims.get("rol", String.class);

                    var autoridad = new SimpleGrantedAuthority("ROLE_" + rol);
                    var autenticacion = new UsernamePasswordAuthenticationToken(usuarioId, null, List.of(autoridad));
                    SecurityContextHolder.getContext().setAuthentication(autenticacion);
                }
            } catch (Exception ignored) {
                SecurityContextHolder.clearContext();
            }
        }
        filterChain.doFilter(request, response);
    }
}