package com.medpulse.dominio.servicio;

import com.medpulse.dominio.modelo.TipoCobertura;
import java.math.BigDecimal;

public interface EstrategiaTarifa {
    TipoCobertura obtenerTipoSoportado();
    BigDecimal calcularTarifaFinal(BigDecimal tarifaBase);
}