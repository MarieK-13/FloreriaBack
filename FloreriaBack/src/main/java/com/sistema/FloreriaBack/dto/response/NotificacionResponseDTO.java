package com.sistema.FloreriaBack.dto.response;

import java.time.LocalDateTime;
import java.util.UUID;

public record NotificacionResponseDTO(
        UUID id,
        String titulo,
        String mensaje,
        UUID pedidoId,
        boolean leida,
        LocalDateTime fecha) {
}
