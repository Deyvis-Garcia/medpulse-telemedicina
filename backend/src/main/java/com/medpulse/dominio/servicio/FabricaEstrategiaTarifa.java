package com.medpulse.dominio.servicio;

import com.medpulse.dominio.excepcion.ReglaNegocioExcepcion;
import com.medpulse.dominio.modelo.TipoCobertura;

import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

public class FabricaEstrategiaTarifa {
    private final Map<TipoCobertura, EstrategiaTarifa> estrategias;

    public FabricaEstrategiaTarifa(List<EstrategiaTarifa> listaEstrategias){
        this.estrategias = listaEstrategias.stream().collect(Collectors.toMap(EstrategiaTarifa::obtenerTipoSoportado, Function.identity()));
    }
    public EstrategiaTarifa obtenerEstrategia(TipoCobertura tipoCobertura){
        EstrategiaTarifa estrategia = this.estrategias.get(tipoCobertura);
        if (estrategia == null){
            throw new ReglaNegocioExcepcion("Tipo de cobertura no soportado: " + tipoCobertura);
        }
        return estrategia;
    }
}
