package com.sistema.FloreriaBack.controller;

import com.sistema.FloreriaBack.dto.request.OcasionRequestDTO;
import com.sistema.FloreriaBack.dto.response.OcasionResponseDTO;
import com.sistema.FloreriaBack.service.OcasionService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/ocasiones")
public class OcasionController {

    private final OcasionService service;

    public OcasionController(OcasionService service) {
        this.service = service;
    }

    @GetMapping
    public List<OcasionResponseDTO> listar() {
        return service.listar();
    }

    @GetMapping("/{id}")
    public OcasionResponseDTO buscarPorId(@PathVariable UUID id) {
        return service.buscarPorId(id);
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMINISTRADOR')")
    public ResponseEntity<OcasionResponseDTO> registrar(@Valid @RequestBody OcasionRequestDTO dto) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.registrar(dto));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMINISTRADOR')")
    public OcasionResponseDTO actualizar(@PathVariable UUID id, @Valid @RequestBody OcasionRequestDTO dto) {
        return service.actualizar(id, dto);
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMINISTRADOR')")
    public ResponseEntity<Void> eliminar(@PathVariable UUID id) {
        service.eliminar(id);
        return ResponseEntity.noContent().build();
    }
}
