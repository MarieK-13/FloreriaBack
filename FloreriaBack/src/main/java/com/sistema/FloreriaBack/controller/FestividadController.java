package com.sistema.FloreriaBack.controller;

import com.sistema.FloreriaBack.dto.request.FestividadRequestDTO;
import com.sistema.FloreriaBack.dto.response.FestividadResponseDTO;
import com.sistema.FloreriaBack.service.FestividadService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/festividades")
public class FestividadController {

    private final FestividadService service;

    public FestividadController(FestividadService service) {
        this.service = service;
    }

    @GetMapping
    public List<FestividadResponseDTO> listar() {
        return service.listar();
    }

    @GetMapping("/proximas")
    public List<FestividadResponseDTO> proximas(@RequestParam(defaultValue = "3") int limite) {
        return service.proximas(limite);
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMINISTRADOR')")
    public ResponseEntity<FestividadResponseDTO> crear(@Valid @RequestBody FestividadRequestDTO dto) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.crear(dto));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMINISTRADOR')")
    public FestividadResponseDTO actualizar(@PathVariable UUID id, @Valid @RequestBody FestividadRequestDTO dto) {
        return service.actualizar(id, dto);
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMINISTRADOR')")
    public ResponseEntity<Void> eliminar(@PathVariable UUID id) {
        service.eliminar(id);
        return ResponseEntity.noContent().build();
    }
}
