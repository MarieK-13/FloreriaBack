package com.sistema.FloreriaBack.repository;

import com.sistema.FloreriaBack.model.DetallePedido;
import com.sistema.FloreriaBack.model.enums.EstadoPedido;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Set;
import java.util.UUID;

public interface DetallePedidoRepository extends JpaRepository<DetallePedido, UUID> {
    boolean existsByProductoId(UUID productoId);

    @Query("SELECT d.producto.id, d.productoNombre, SUM(d.cantidad), SUM(d.subtotal) FROM DetallePedido d " +
           "WHERE d.pedido.fechaPedido >= :desde AND d.pedido.fechaPedido < :hasta AND d.pedido.estado IN :estados " +
           "GROUP BY d.producto.id, d.productoNombre ORDER BY SUM(d.cantidad) DESC")
    List<Object[]> productosMasVendidos(@Param("desde") LocalDateTime desde,
                                        @Param("hasta") LocalDateTime hasta,
                                        @Param("estados") Set<EstadoPedido> estados,
                                        Pageable pageable);

    @Query("SELECT c.id, c.nombre, SUM(d.subtotal) FROM DetallePedido d JOIN d.producto p JOIN p.categoria c " +
           "WHERE d.pedido.fechaPedido >= :desde AND d.pedido.fechaPedido < :hasta AND d.pedido.estado IN :estados " +
           "GROUP BY c.id, c.nombre ORDER BY SUM(d.subtotal) DESC")
    List<Object[]> ventasPorCategoria(@Param("desde") LocalDateTime desde,
                                      @Param("hasta") LocalDateTime hasta,
                                      @Param("estados") Set<EstadoPedido> estados);
}
