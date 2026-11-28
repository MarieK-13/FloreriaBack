package com.sistema.FloreriaBack.repository;

import org.springframework.data.jpa.repository.JpaRepository;

import com.sistema.FloreriaBack.model.Usuario;

import java.time.LocalDateTime;
import java.util.Optional;
import java.util.UUID;

public interface UsuarioRepository extends JpaRepository<Usuario, UUID>{
    Optional<Usuario> findByEmail(String email);
    Optional<Usuario> findByEmailIgnoreCase(String email);
    boolean existsByEmail(String email);
    boolean existsByEmailIgnoreCase(String email);
    boolean existsByEmailIgnoreCaseAndIdNot(String email, UUID id);

    long countByRolAndActivoTrue(com.sistema.FloreriaBack.model.enums.RolUsuario rol);

    long countByRolAndFechaRegistroGreaterThanEqual(com.sistema.FloreriaBack.model.enums.RolUsuario rol, LocalDateTime desde);
}
