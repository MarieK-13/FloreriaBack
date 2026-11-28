package com.sistema.FloreriaBack.security;

import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;

import java.util.Optional;

public final class UsuarioActual {

    private UsuarioActual() {
    }

    public static Optional<UsuarioPrincipal> obtener() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth != null && auth.getPrincipal() instanceof UsuarioPrincipal principal) {
            return Optional.of(principal);
        }
        return Optional.empty();
    }
}
