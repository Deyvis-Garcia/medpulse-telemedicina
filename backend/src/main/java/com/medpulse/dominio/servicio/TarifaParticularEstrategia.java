package com.medpulse.dominio.servicio;

import com.medpulse.dominio.modelo.TipoCobertura;
import java.math.BigDecimal;

public class TarifaParticularEstrategia  implements EstrategiaTarifa {
    @Override
    public TipoCobertura obtenerTipoSoportado(){
        return TipoCobertura.PARTICULAR;
    }
    @Override
    public BigDecimal calcularTarifaFinal(BigDecimal tarifaBase){
        return tarifaBase; // 100% de la tarifa base
    }
}
