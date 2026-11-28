package com.sistema.FloreriaBack.repository;

import com.sistema.FloreriaBack.model.MovimientoInventario;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.repository.query.Param;
import org.springframework.data.jpa.repository.Query;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

public interface MovimientoInventarioRepository extends JpaRepository<MovimientoInventario, UUID> {

    List<MovimientoInventario> findTop100ByOrderByFechaDesc();

    @Query("SELECT COALESCE(SUM(m.costoTotal), 0) FROM MovimientoInventario m " +
           "WHERE m.tipo = com.sistema.FloreriaBack.model.enums.TipoMovimiento.ENTRADA " +
           "AND m.fecha >= :desde AND m.fecha < :hasta")
    BigDecimal sumarCompras(@Param("desde") LocalDateTime desde, @Param("hasta") LocalDateTime hasta);

    List<MovimientoInventario> findTop100ByProductoIdOrderByFechaDesc(UUID productoId);
}
