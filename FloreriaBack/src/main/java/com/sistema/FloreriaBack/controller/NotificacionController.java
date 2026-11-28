package com.sistema.FloreriaBack.controller;

import com.sistema.FloreriaBack.dto.response.NotificacionResponseDTO;
import com.sistema.FloreriaBack.security.UsuarioPrincipal;
import com.sistema.FloreriaBack.service.NotificacionService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/notificaciones")
@PreAuthorize("isAuthenticated()")
public class NotificacionController {

    private final NotificacionService service;

    public NotificacionController(NotificacionService service) {
        this.service = service;
    }

    @GetMapping
    public List<NotificacionResponseDTO> listar(@AuthenticationPrincipal UsuarioPrincipal usuario) {
        return service.listarMias(usuario.getId());
    }

    @GetMapping("/no-leidas")
    public Map<String, Long> contarNoLeidas(@AuthenticationPrincipal UsuarioPrincipal usuario) {
        return Map.of("cantidad", service.contarNoLeidas(usuario.getId()));
    }

    @PatchMapping("/{id}/leida")
    public NotificacionResponseDTO marcarLeida(@PathVariable UUID id,
                                               @AuthenticationPrincipal UsuarioPrincipal usuario) {
        return service.marcarLeida(id, usuario.getId());
    }

    @PatchMapping("/leer-todas")
    public ResponseEntity<Void> marcarTodas(@AuthenticationPrincipal UsuarioPrincipal usuario) {
        service.marcarTodasLeidas(usuario.getId());
        return ResponseEntity.noContent().build();
    }
}
