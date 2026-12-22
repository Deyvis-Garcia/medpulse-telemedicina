package com.medpulse.infraestructura.configuracion;

import com.medpulse.aplicacion.caso_uso.ReservarCitaServicio;
import com.medpulse.dominio.puerto.entrada.ReservarCitaCasoUso;
import com.medpulse.dominio.puerto.salida.BloqueoHorarioPuerto;
import com.medpulse.dominio.puerto.salida.CitaRepositorioPuerto;
import com.medpulse.dominio.servicio.*;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.util.List;

@Configuration
public class ConfiguracionBeans {
    @Bean
    public FabricaEstrategiaTarifa fabricaEstrategiaTarifa(){
        return new FabricaEstrategiaTarifa(List.of(
                new TarifaParticularEstrategia(),
                new TarifaSeguroEstrategia(),
                new TarifaEmergenciaEstrategia()
        ));
    }
    @Bean
    public ReservarCitaCasoUso reservarCitaCasoUso(CitaRepositorioPuerto citaRepositorio, BloqueoHorarioPuerto bloqueoHorario, FabricaEstrategiaTarifa fabricaTarifa){
        return new ReservarCitaServicio(citaRepositorio, bloqueoHorario, fabricaTarifa);
    }
}
