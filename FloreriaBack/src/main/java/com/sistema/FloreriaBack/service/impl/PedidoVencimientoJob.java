package com.sistema.FloreriaBack.service.impl;

import com.sistema.FloreriaBack.model.enums.EstadoPedido;
import com.sistema.FloreriaBack.repository.PedidoRepository;
import com.sistema.FloreriaBack.service.PedidoService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.UUID;
import java.util.function.Consumer;

@Component
public class PedidoVencimientoJob {

    private static final Logger log = LoggerFactory.getLogger(PedidoVencimientoJob.class);

    private final PedidoRepository pedidoRepository;
    private final PedidoService pedidoService;

    public PedidoVencimientoJob(PedidoRepository pedidoRepository, PedidoService pedidoService) {
        this.pedidoRepository = pedidoRepository;
        this.pedidoService = pedidoService;
    }

    @Scheduled(initialDelayString = "${app.pedidos.revision-ms:60000}",
               fixedDelayString = "${app.pedidos.revision-ms:60000}")
    public void revisarVencimientos() {
        pedidoRepository.buscarIdsConPagoVencido(EstadoPedido.PENDIENTE_PAGO, LocalDateTime.now())
                .forEach(id -> procesar(id, pedidoService::cancelarPorPagoVencido));
        pedidoRepository.buscarIdsNoRecogidos(EstadoPedido.LISTO_PARA_RECOJO, LocalDate.now())
                .forEach(id -> procesar(id, pedidoService::marcarNoRecogido));
    }

    private void procesar(UUID id, Consumer<UUID> accion) {
        try {
            accion.accept(id);
        } catch (RuntimeException ex) {
            log.warn("No se pudo procesar el vencimiento del pedido {}: {}", id, ex.getMessage());
        }
    }
}
