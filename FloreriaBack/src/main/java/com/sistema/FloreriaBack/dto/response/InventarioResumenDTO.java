package com.sistema.FloreriaBack.dto.response;

import java.util.List;

public record InventarioResumenDTO(
        long totalProductos,
        long enStock,
        long stockBajo,
        long agotados,
        List<InventarioItemDTO> criticos) {
}
