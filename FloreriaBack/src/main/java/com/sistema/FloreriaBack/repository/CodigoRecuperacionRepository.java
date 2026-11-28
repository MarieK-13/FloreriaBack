package com.sistema.FloreriaBack.repository;

import com.sistema.FloreriaBack.model.CodigoRecuperacion;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;
import java.util.UUID;

public interface CodigoRecuperacionRepository extends JpaRepository<CodigoRecuperacion, UUID> {

    Optional<CodigoRecuperacion> findFirstByUsuarioIdAndUsadoFalseOrderByCreadoEnDesc(UUID usuarioId);

    @Modifying
    @Query("UPDATE CodigoRecuperacion c SET c.usado = true WHERE c.usuarioId = :usuarioId AND c.usado = false")
    int invalidarPendientes(@Param("usuarioId") UUID usuarioId);
}
