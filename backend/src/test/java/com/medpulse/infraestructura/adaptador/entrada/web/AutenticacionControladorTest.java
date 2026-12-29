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
import org.junit.jupiter.api.Test;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseEntity;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.anyLong;
import static org.mockito.Mockito.anyString;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class AutenticacionControladorTest {

    @Test
    void loginDevuelvePerfilYColocaTokensEnCookiesHttpOnly() {
        SpringDataUsuarioRepositorio usuarioRepo = mock(SpringDataUsuarioRepositorio.class);
        PasswordEncoder passwordEncoder = mock(PasswordEncoder.class);
        ProveedorJwt proveedorJwt = mock(ProveedorJwt.class);
        TokenRevocadoPuerto tokenRevocadoPuerto = mock(TokenRevocadoPuerto.class);
        StringRedisTemplate redisTemplate = mock(StringRedisTemplate.class);
        UsuarioEntidadJpa usuario = usuario();
        when(usuarioRepo.findByCorreo(usuario.getCorreo())).thenReturn(Optional.of(usuario));
        when(passwordEncoder.matches("clave", "hash")).thenReturn(true);
        when(proveedorJwt.generarTokenAcceso(usuario.getId(), usuario.getCorreo(), "PACIENTE"))
                .thenReturn("jwt-acceso");
        when(proveedorJwt.generarTokenRefresco(usuario.getId(), usuario.getCorreo(), "PACIENTE"))
                .thenReturn("jwt-refresco");

        AutenticacionControlador controlador = controlador(
                usuarioRepo, passwordEncoder, proveedorJwt, tokenRevocadoPuerto, redisTemplate, false);

        ResponseEntity<RespuestaAutenticacion> respuesta = controlador.login(
                new AutenticacionControlador.SolicitudLogin(usuario.getCorreo(), "clave"));

        assertEquals(new RespuestaAutenticacion(usuario.getId().toString(), usuario.getCorreo(), "PACIENTE"),
                respuesta.getBody());
        List<String> cookies = respuesta.getHeaders().get(HttpHeaders.SET_COOKIE);
        assertEquals(2, cookies.size());
        assertTrue(cookies.get(0).contains("tokenAcceso=jwt-acceso"));
        assertTrue(cookies.get(1).contains("tokenRefresco=jwt-refresco"));
        for (String cookie : cookies) {
            assertTrue(cookie.contains("HttpOnly"));
            assertTrue(cookie.contains("Path=/"));
            assertTrue(cookie.contains("SameSite=Lax"));
            assertFalse(cookie.contains("Secure"));
        }
    }

    @Test
    void revocarRevocaAmbasCookiesYLasExpira() {
        SpringDataUsuarioRepositorio usuarioRepo = mock(SpringDataUsuarioRepositorio.class);
        PasswordEncoder passwordEncoder = mock(PasswordEncoder.class);
        ProveedorJwt proveedorJwt = mock(ProveedorJwt.class);
        TokenRevocadoPuerto tokenRevocadoPuerto = mock(TokenRevocadoPuerto.class);
        StringRedisTemplate redisTemplate = mock(StringRedisTemplate.class);
        Claims claimsAcceso = mock(Claims.class);
        Claims claimsRefresco = mock(Claims.class);
        when(proveedorJwt.obtenerClaims("jwt-acceso")).thenReturn(claimsAcceso);
        when(proveedorJwt.obtenerClaims("jwt-refresco")).thenReturn(claimsRefresco);
        when(claimsAcceso.getId()).thenReturn("id-acceso");
        when(claimsRefresco.getId()).thenReturn("id-refresco");
        when(proveedorJwt.obtenerSegundosRestantes(claimsAcceso)).thenReturn(300L);
        when(proveedorJwt.obtenerSegundosRestantes(claimsRefresco)).thenReturn(600L);

        AutenticacionControlador controlador = controlador(
                usuarioRepo, passwordEncoder, proveedorJwt, tokenRevocadoPuerto, redisTemplate, false);
        MockHttpServletRequest request = new MockHttpServletRequest();
        request.setCookies(new Cookie("tokenAcceso", "jwt-acceso"), new Cookie("tokenRefresco", "jwt-refresco"));

        ResponseEntity<?> respuesta = controlador.revocar(request);

        verify(tokenRevocadoPuerto).revocarToken("id-acceso", 300L);
        verify(tokenRevocadoPuerto).revocarToken("id-refresco", 600L);
        List<String> cookies = respuesta.getHeaders().get(HttpHeaders.SET_COOKIE);
        assertEquals(2, cookies.size());
        assertTrue(cookies.get(0).contains("tokenAcceso="));
        assertTrue(cookies.get(1).contains("tokenRefresco="));
        assertTrue(cookies.stream().allMatch(cookie -> cookie.contains("Max-Age=0")));
    }

    @Test
    void loginRechazaCuentaDesactivada() {
        SpringDataUsuarioRepositorio usuarioRepo = mock(SpringDataUsuarioRepositorio.class);
        PasswordEncoder passwordEncoder = mock(PasswordEncoder.class);
        ProveedorJwt proveedorJwt = mock(ProveedorJwt.class);
        TokenRevocadoPuerto tokenRevocadoPuerto = mock(TokenRevocadoPuerto.class);
        StringRedisTemplate redisTemplate = mock(StringRedisTemplate.class);
        UsuarioEntidadJpa usuario = usuario();
        usuario.setActivo(false);
        when(usuarioRepo.findByCorreo(usuario.getCorreo())).thenReturn(Optional.of(usuario));
        AutenticacionControlador controlador = controlador(
                usuarioRepo, passwordEncoder, proveedorJwt, tokenRevocadoPuerto, redisTemplate, false);

        ReglaNegocioExcepcion excepcion = assertThrows(ReglaNegocioExcepcion.class, () ->
                controlador.login(new AutenticacionControlador.SolicitudLogin(usuario.getCorreo(), "clave")));

        assertEquals("La cuenta está desactivada.", excepcion.getMessage());
        verify(passwordEncoder, never()).matches("clave", "hash");
    }

    @Test
    void refrescarRechazaCuentaDesactivadaSinRotarElToken() {
        SpringDataUsuarioRepositorio usuarioRepo = mock(SpringDataUsuarioRepositorio.class);
        PasswordEncoder passwordEncoder = mock(PasswordEncoder.class);
        ProveedorJwt proveedorJwt = mock(ProveedorJwt.class);
        TokenRevocadoPuerto tokenRevocadoPuerto = mock(TokenRevocadoPuerto.class);
        StringRedisTemplate redisTemplate = mock(StringRedisTemplate.class);
        Claims claims = mock(Claims.class);
        UsuarioEntidadJpa usuario = usuario();
        usuario.setActivo(false);
        when(proveedorJwt.obtenerClaims("jwt-refresco")).thenReturn(claims);
        when(claims.getId()).thenReturn("jti-refresco");
        when(claims.get("tipo", String.class)).thenReturn("REFRESCO");
        when(claims.get("usuarioId", String.class)).thenReturn(usuario.getId().toString());
        when(tokenRevocadoPuerto.estaRevocado("jti-refresco")).thenReturn(false);
        when(usuarioRepo.findById(usuario.getId())).thenReturn(Optional.of(usuario));
        MockHttpServletRequest request = new MockHttpServletRequest();
        request.setCookies(new Cookie("tokenRefresco", "jwt-refresco"));
        AutenticacionControlador controlador = controlador(
                usuarioRepo, passwordEncoder, proveedorJwt, tokenRevocadoPuerto, redisTemplate, false);

        ReglaNegocioExcepcion excepcion = assertThrows(ReglaNegocioExcepcion.class,
                () -> controlador.refrescar(request));

        assertEquals("La cuenta está desactivada.", excepcion.getMessage());
        verify(tokenRevocadoPuerto, never()).revocarToken(anyString(), anyLong());
    }

    @Test
    void sesionActualDevuelveDatosBasicosDelUsuarioAutenticado() {
        SpringDataUsuarioRepositorio usuarioRepo = mock(SpringDataUsuarioRepositorio.class);
        UsuarioEntidadJpa usuario = usuario();
        usuario.setNombreCompleto("Paciente Demo");
        when(usuarioRepo.findById(usuario.getId())).thenReturn(Optional.of(usuario));
        var auth = new UsernamePasswordAuthenticationToken(usuario.getId().toString(), null, List.of());
        AutenticacionControlador controlador = controlador(
                usuarioRepo, mock(PasswordEncoder.class), mock(ProveedorJwt.class),
                mock(TokenRevocadoPuerto.class), mock(StringRedisTemplate.class), false);

        ResponseEntity<AutenticacionControlador.ResumenSesion> respuesta = controlador.obtenerSesionActual(auth);

        assertEquals(new AutenticacionControlador.ResumenSesion(
                usuario.getId(), "Paciente Demo", usuario.getCorreo(), "PACIENTE", true), respuesta.getBody());
    }

    private UsuarioEntidadJpa usuario() {
        UsuarioEntidadJpa usuario = new UsuarioEntidadJpa();
        usuario.setId(UUID.randomUUID());
        usuario.setCorreo("paciente@medpulse.com");
        usuario.setContrasenaHash("hash");
        usuario.setRol(RolUsuario.PACIENTE);
        return usuario;
    }

    private AutenticacionControlador controlador(
            SpringDataUsuarioRepositorio usuarioRepo,
            PasswordEncoder passwordEncoder,
            ProveedorJwt proveedorJwt,
            TokenRevocadoPuerto tokenRevocadoPuerto,
            StringRedisTemplate redisTemplate,
            boolean cookiesSeguras) {
        return new AutenticacionControlador(
                usuarioRepo,
                passwordEncoder,
                proveedorJwt,
                tokenRevocadoPuerto,
                redisTemplate,
                cookiesSeguras,
                900_000L,
                604_800_000L);
    }
}
