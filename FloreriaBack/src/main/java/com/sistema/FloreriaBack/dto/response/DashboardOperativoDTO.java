package com.sistema.FloreriaBack.dto.response;

import com.sistema.FloreriaBack.model.enums.EstadoPedido;
import com.sistema.FloreriaBack.model.enums.FranjaHoraria;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.UUID;

public record DashboardOperativoDTO(
        LocalDate fecha,
        Map<EstadoPedido, Long> pedidosHoy,
        long pagosPorValidar,
        long porPreparar,
        long personalizadosPendientes,
        List<Recojo> recojosHoy,
        long recojosManana,
        InventarioResumenDTO stock,
        List<FestividadResponseDTO> proximasFechas,
        List<PedidoReciente> ultimosPedidos) {

    public record Recojo(UUID pedidoId, FranjaHoraria franjaHoraria, String nombreRecoge, EstadoPedido estado, BigDecimal total) {
    }

    public record PedidoReciente(UUID pedidoId, LocalDateTime fechaPedido, String cliente, EstadoPedido estado, BigDecimal total) {
    }
}
