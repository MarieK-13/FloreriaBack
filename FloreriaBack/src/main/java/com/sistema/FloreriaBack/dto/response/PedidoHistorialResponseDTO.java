package com.sistema.FloreriaBack.dto.response;

import com.sistema.FloreriaBack.model.enums.EstadoPedido;

import java.time.LocalDateTime;

public record PedidoHistorialResponseDTO(
        EstadoPedido estadoAnterior,
        EstadoPedido estadoNuevo,
        String usuarioNombre,
        String motivo,
        LocalDateTime fecha) {
}
