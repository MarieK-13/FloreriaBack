package com.sistema.FloreriaBack.service;

import com.sistema.FloreriaBack.dto.response.NotificacionResponseDTO;

import java.util.List;
import java.util.UUID;

public interface NotificacionService {
    void notificar(UUID usuarioId, String titulo, String mensaje, UUID pedidoId);

    List<NotificacionResponseDTO> listarMias(UUID usuarioId);

    long contarNoLeidas(UUID usuarioId);

    NotificacionResponseDTO marcarLeida(UUID id, UUID usuarioId);

    void marcarTodasLeidas(UUID usuarioId);
}
