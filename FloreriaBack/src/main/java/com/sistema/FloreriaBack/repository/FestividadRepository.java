package com.sistema.FloreriaBack.repository;

import com.sistema.FloreriaBack.model.Festividad;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface FestividadRepository extends JpaRepository<Festividad, UUID> {

    @EntityGraph(attributePaths = "items")
    List<Festividad> findByActivaTrue();

    @EntityGraph(attributePaths = "items")
    List<Festividad> findAllByOrderByMesInicioAscDiaInicioAsc();

    boolean existsByNombreIgnoreCase(String nombre);

    boolean existsByNombreIgnoreCaseAndIdNot(String nombre, UUID id);
}
