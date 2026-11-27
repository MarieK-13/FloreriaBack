package com.sistema.FloreriaBack.controller;

import com.sistema.FloreriaBack.dto.request.CampanaRequestDTO;
import com.sistema.FloreriaBack.dto.response.CampanaResponseDTO;
import com.sistema.FloreriaBack.service.CampanaService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/campanas")
public class CampanaController {

    private final CampanaService service;

    public CampanaController(CampanaService service) {
        this.service = service;
    }

    @GetMapping
    public List<CampanaResponseDTO> listar(@RequestParam(required = false) Boolean activas) {
        return service.listar(activas);
    }

    @GetMapping("/{id}")
    public CampanaResponseDTO buscarPorId(@PathVariable UUID id) {
        return service.buscarPorId(id);
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMINISTRADOR')")
    public ResponseEntity<CampanaResponseDTO> crear(@Valid @RequestBody CampanaRequestDTO dto) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.crear(dto));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMINISTRADOR')")
    public CampanaResponseDTO actualizar(@PathVariable UUID id, @Valid @RequestBody CampanaRequestDTO dto) {
        return service.actualizar(id, dto);
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMINISTRADOR')")
    public ResponseEntity<Void> eliminar(@PathVariable UUID id) {
        service.eliminar(id);
        return ResponseEntity.noContent().build();
    }
}
