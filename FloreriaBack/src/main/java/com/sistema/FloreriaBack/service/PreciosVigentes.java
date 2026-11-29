package com.sistema.FloreriaBack.service;

import com.sistema.FloreriaBack.model.Producto;
import com.sistema.FloreriaBack.util.Precios;

import java.math.BigDecimal;
import java.util.Map;
import java.util.UUID;

public record PreciosVigentes(Map<UUID, Integer> descuentosDeCampana) {

    public static final PreciosVigentes SIN_CAMPANAS = new PreciosVigentes(Map.of());

    public int descuentoDe(Producto producto) {
        int propio = producto.getDescuentoPorcentaje() != null ? producto.getDescuentoPorcentaje() : 0;
        return Math.max(propio, descuentosDeCampana.getOrDefault(producto.getId(), 0));
    }

    public BigDecimal precioFinal(Producto producto) {
        return Precios.conDescuento(producto.getPrecio(), descuentoDe(producto));
    }
}
