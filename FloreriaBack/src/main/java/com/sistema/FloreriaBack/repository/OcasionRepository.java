package com.sistema.FloreriaBack.repository;

import com.sistema.FloreriaBack.model.Ocasion;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;
import java.util.UUID;

public interface OcasionRepository extends JpaRepository<Ocasion, UUID> {
    Optional<Ocasion> findByNombreIgnoreCase(String nombre);
    boolean existsByNombreIgnoreCase(String nombre);
    boolean existsByNombreIgnoreCaseAndIdNot(String nombre, UUID id);
}
