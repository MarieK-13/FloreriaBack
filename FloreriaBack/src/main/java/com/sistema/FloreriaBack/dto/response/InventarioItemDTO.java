package com.sistema.FloreriaBack.dto.response;

import java.util.UUID;

public record InventarioItemDTO(
        UUID productoId,
        String nombre,
        String categoriaNombre,
        String imagenUrl,
        int stock,
        int stockMinimo,
        String estado) {
}
