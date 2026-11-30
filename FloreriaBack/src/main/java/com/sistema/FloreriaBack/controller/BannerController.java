package com.sistema.FloreriaBack.controller;

import com.sistema.FloreriaBack.dto.request.BannerRequestDTO;
import com.sistema.FloreriaBack.dto.response.BannerResponseDTO;
import com.sistema.FloreriaBack.service.BannerService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/banners")
public class BannerController {
    private final BannerService service;

    public BannerController(BannerService service) {
        this.service = service;
    }

    @GetMapping
    public List<BannerResponseDTO> listar(@RequestParam(required = false) Boolean activos) {
        return service.listar(activos);
    }

    @GetMapping("/{id}")
    public BannerResponseDTO buscarPorId(@PathVariable UUID id) {
        return service.buscarPorId(id);
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMINISTRADOR', 'OPERARIO')")
    public ResponseEntity<BannerResponseDTO> registrar(@Valid @RequestBody BannerRequestDTO dto) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.registrar(dto));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMINISTRADOR', 'OPERARIO')")
    public BannerResponseDTO actualizar(@PathVariable UUID id, @Valid @RequestBody BannerRequestDTO dto) {
        return service.actualizar(id, dto);
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMINISTRADOR', 'OPERARIO')")
    public ResponseEntity<Void> eliminar(@PathVariable UUID id) {
        service.eliminar(id);
        return ResponseEntity.noContent().build();
    }
}
