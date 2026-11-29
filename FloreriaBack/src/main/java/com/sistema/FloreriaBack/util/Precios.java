package com.sistema.FloreriaBack.util;

import java.math.BigDecimal;
import java.math.RoundingMode;

public final class Precios {

    private static final BigDecimal CIEN = BigDecimal.valueOf(100);

    private Precios() {
    }

    public static BigDecimal conDescuento(BigDecimal precio, int porcentaje) {
        if (precio == null || porcentaje <= 0) {
            return precio;
        }
        int acotado = Math.min(porcentaje, 100);
        return precio.multiply(BigDecimal.valueOf(100L - acotado)).divide(CIEN, 2, RoundingMode.HALF_UP);
    }
}
