package com.sistema.FloreriaBack.service;

import com.sistema.FloreriaBack.model.Campana;
import com.sistema.FloreriaBack.model.Producto;
import com.sistema.FloreriaBack.repository.CampanaRepository;
import org.springframework.stereotype.Component;

import java.time.LocalDate;
import java.time.ZoneId;
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;

@Component
public class CalculadoraPrecios {

    private static final ZoneId ZONA_TIENDA = ZoneId.of("America/Lima");

    private final CampanaRepository campanaRepository;

    public CalculadoraPrecios(CampanaRepository campanaRepository) {
        this.campanaRepository = campanaRepository;
    }

    // Los descuentos no se suman: si un producto está en varias campañas gana la más alta
    public PreciosVigentes vigentes() {
        Map<UUID, Integer> descuentos = new HashMap<>();
        for (Campana campana : campanaRepository.buscarActivas(LocalDate.now(ZONA_TIENDA))) {
            for (Producto producto : campana.getProductos()) {
                descuentos.merge(producto.getId(), campana.getDescuentoPorcentaje(), Math::max);
            }
        }
        return new PreciosVigentes(descuentos);
    }
}
