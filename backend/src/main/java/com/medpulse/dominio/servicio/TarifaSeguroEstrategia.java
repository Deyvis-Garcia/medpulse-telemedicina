package com.medpulse.dominio.servicio;

import com.medpulse.dominio.modelo.TipoCobertura;
import java.math.BigDecimal;
import java.math.RoundingMode;

public class TarifaSeguroEstrategia implements EstrategiaTarifa{
    private static final BigDecimal FACTOR_COPAGO = new BigDecimal("0.30");
    @Override
    public TipoCobertura obtenerTipoSoportado(){
        return TipoCobertura.SEGURO_PRIVADO;
    }
    @Override
    public BigDecimal calcularTarifaFinal(BigDecimal tarifaBase){
        return tarifaBase.multiply(FACTOR_COPAGO).setScale(2, RoundingMode.HALF_UP);
    }
}
