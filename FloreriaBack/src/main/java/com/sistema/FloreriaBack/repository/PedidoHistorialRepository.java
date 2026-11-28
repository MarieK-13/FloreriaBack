package com.sistema.FloreriaBack.repository;

import com.sistema.FloreriaBack.model.PedidoHistorial;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface PedidoHistorialRepository extends JpaRepository<PedidoHistorial, UUID> {
    List<PedidoHistorial> findByPedidoIdOrderByFechaAsc(UUID pedidoId);
}
