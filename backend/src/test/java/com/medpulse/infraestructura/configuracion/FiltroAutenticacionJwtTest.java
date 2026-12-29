package com.medpulse.infraestructura.configuracion;

import com.medpulse.dominio.puerto.salida.TokenRevocadoPuerto;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.security.core.context.SecurityContextHolder;

import java.util.UUID;
import java.util.concurrent.atomic.AtomicBoolean;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class FiltroAutenticacionJwtTest {

    @AfterEach
    void limpiarContextoSeguridad() {
        SecurityContextHolder.clearContext();
    }

    @Test
    void autenticaElUsuarioDesdeLaCookieTokenAcceso() throws Exception {
        UUID usuarioId = UUID.randomUUID();
        ProveedorJwt proveedorJwt = new ProveedorJwt(
                "clave-secreta-de-prueba-medpulse-para-firmar-tokens",
                60_000,
                120_000
        );
        String token = proveedorJwt.generarTokenAcceso(usuarioId, "paciente@medpulse.com", "PACIENTE");
        TokenRevocadoPuerto tokenRevocadoPuerto = mock(TokenRevocadoPuerto.class);
        when(tokenRevocadoPuerto.estaRevocado(org.mockito.ArgumentMatchers.anyString())).thenReturn(false);
        FiltroAutenticacionJwt filtro = new FiltroAutenticacionJwt(proveedorJwt, tokenRevocadoPuerto);
        MockHttpServletRequest solicitud = new MockHttpServletRequest();
        solicitud.setCookies(new Cookie("tokenAcceso", token));
        MockHttpServletResponse respuesta = new MockHttpServletResponse();
        AtomicBoolean filtroSiguienteEjecutado = new AtomicBoolean();

        filtro.doFilter(solicitud, respuesta, (request, response) ->
                filtroSiguienteEjecutado.set(true));

        var autenticacion = SecurityContextHolder.getContext().getAuthentication();
        assertEquals(usuarioId.toString(), autenticacion.getPrincipal());
        assertTrue(autenticacion.getAuthorities().stream()
                .anyMatch(autoridad -> autoridad.getAuthority().equals("ROLE_PACIENTE")));
        assertTrue(filtroSiguienteEjecutado.get());
        verify(tokenRevocadoPuerto).estaRevocado(org.mockito.ArgumentMatchers.anyString());
    }
}
