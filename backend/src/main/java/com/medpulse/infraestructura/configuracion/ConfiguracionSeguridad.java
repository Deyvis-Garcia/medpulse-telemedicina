package com.medpulse.infraestructura.configuracion;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.HttpStatusEntryPoint;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

@Configuration
@EnableMethodSecurity
public class ConfiguracionSeguridad {

    private final FiltroAutenticacionJwt filtroJwt;

    public ConfiguracionSeguridad(FiltroAutenticacionJwt filtroJwt){
        this.filtroJwt = filtroJwt;
    }
    @Bean
    public SecurityFilterChain cadenaSeguridad(HttpSecurity http) throws Exception {
        return http
                .cors(Customizer.withDefaults())
                .csrf(AbstractHttpConfigurer::disable)
                .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .exceptionHandling(excepciones ->
                        excepciones.authenticationEntryPoint(new HttpStatusEntryPoint(HttpStatus.UNAUTHORIZED)))
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers("/api/v1/autenticacion/me").authenticated()
                        .requestMatchers(HttpMethod.GET, "/api/v1/medicos", "/api/v1/medicos/**")
                        .permitAll()
                        .requestMatchers(
                                "/api/v1/autenticacion/registrar",
                                "/api/v1/autenticacion/login",
                                "/api/v1/autenticacion/refrescar",
                                "/api/v1/autenticacion/revocar",
                                "/api/v1/autenticacion/olvide-contrasena",
                                "/api/v1/autenticacion/restablecer-contrasena"
                        ).permitAll()
                        .anyRequest().authenticated())
                .addFilterBefore(filtroJwt, UsernamePasswordAuthenticationFilter.class)
                .build();
    }
    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }
}
