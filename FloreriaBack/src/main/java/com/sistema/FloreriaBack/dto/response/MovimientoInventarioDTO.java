package com.sistema.FloreriaBack.dto.response;

import com.sistema.FloreriaBack.model.enums.TipoMovimiento;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.UUID;

public record MovimientoInventarioDTO(
        UUID id,
        UUID productoId,
        String productoNombre,
        TipoMovimiento tipo,
        int cantidad,
        int stockAntes,
        int stockDespues,
        String proveedor,
        BigDecimal costoUnitario,
        BigDecimal costoTotal,
        String nota,
        UUID pedidoId,
        String usuarioNombre,
        LocalDateTime fecha) {
}
