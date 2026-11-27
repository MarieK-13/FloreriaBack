package com.sistema.FloreriaBack.repository;

import com.sistema.FloreriaBack.model.Campana;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface CampanaRepository extends JpaRepository<Campana, UUID> {

    @Query("SELECT DISTINCT c FROM Campana c LEFT JOIN FETCH c.productos " +
           "WHERE c.activa = true AND :hoy BETWEEN c.fechaInicio AND c.fechaFin " +
           "ORDER BY c.fechaInicio ASC")
    List<Campana> buscarActivas(@Param("hoy") LocalDate hoy);

    @Query("SELECT DISTINCT c FROM Campana c LEFT JOIN FETCH c.productos ORDER BY c.fechaInicio DESC")
    List<Campana> listarConProductos();

    @Query("SELECT c FROM Campana c LEFT JOIN FETCH c.productos WHERE c.id = :id")
    Optional<Campana> buscarConProductosPorId(@Param("id") UUID id);

    List<Campana> findByProductosId(UUID productoId);

    boolean existsByNombreIgnoreCase(String nombre);

    boolean existsByNombreIgnoreCaseAndIdNot(String nombre, UUID id);
}
