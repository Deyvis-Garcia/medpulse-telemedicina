package com.medpulse.dominio.servicio;
import com.medpulse.dominio.modelo.TipoCobertura;

import java.math.BigDecimal;
import java.math.RoundingMode;

public class TarifaEmergenciaEstrategia implements EstrategiaTarifa{
    private static final BigDecimal RECARGO_EMERGENCIA = new BigDecimal("1.50");// +50%

    @Override
    public TipoCobertura obtenerTipoSoportado(){
        return TipoCobertura.EMERGENCIA;
    }

    @Override
    public BigDecimal calcularTarifaFinal(BigDecimal tarifaBase){
        return tarifaBase.multiply(RECARGO_EMERGENCIA).setScale(2, RoundingMode.HALF_UP);
    }
}
