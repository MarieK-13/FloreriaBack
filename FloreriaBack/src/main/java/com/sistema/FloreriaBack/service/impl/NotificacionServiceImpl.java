package com.sistema.FloreriaBack.service.impl;

import com.sistema.FloreriaBack.dto.response.NotificacionResponseDTO;
import com.sistema.FloreriaBack.exception.ResourceNotFoundException;
import com.sistema.FloreriaBack.model.Notificacion;
import com.sistema.FloreriaBack.repository.NotificacionRepository;
import com.sistema.FloreriaBack.service.NotificacionService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Service
public class NotificacionServiceImpl implements NotificacionService {

    private final NotificacionRepository repository;

    public NotificacionServiceImpl(NotificacionRepository repository) {
        this.repository = repository;
    }

    @Override
    @Transactional
    public void notificar(UUID usuarioId, String titulo, String mensaje, UUID pedidoId) {
        repository.save(Notificacion.builder()
                .usuarioId(usuarioId)
                .titulo(titulo)
                .mensaje(mensaje)
                .pedidoId(pedidoId)
                .fecha(LocalDateTime.now())
                .build());
    }

    @Override
    @Transactional(readOnly = true)
    public List<NotificacionResponseDTO> listarMias(UUID usuarioId) {
        return repository.findTop30ByUsuarioIdOrderByFechaDesc(usuarioId).stream()
                .map(this::toResponseDTO)
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public long contarNoLeidas(UUID usuarioId) {
        return repository.countByUsuarioIdAndLeidaFalse(usuarioId);
    }

    @Override
    @Transactional
    public NotificacionResponseDTO marcarLeida(UUID id, UUID usuarioId) {
        Notificacion notificacion = repository.findByIdAndUsuarioId(id, usuarioId)
                .orElseThrow(() -> new ResourceNotFoundException("Notificación no encontrada"));
        notificacion.setLeida(true);
        return toResponseDTO(notificacion);
    }

    @Override
    @Transactional
    public void marcarTodasLeidas(UUID usuarioId) {
        repository.marcarTodasComoLeidas(usuarioId);
    }

    private NotificacionResponseDTO toResponseDTO(Notificacion n) {
        return new NotificacionResponseDTO(n.getId(), n.getTitulo(), n.getMensaje(), n.getPedidoId(), n.isLeida(), n.getFecha());
    }
}
