package com.sistema.FloreriaBack.controller;

import com.sistema.FloreriaBack.dto.request.AjusteInventarioRequestDTO;
import com.sistema.FloreriaBack.dto.request.EntradaInventarioRequestDTO;
import com.sistema.FloreriaBack.dto.response.InventarioItemDTO;
import com.sistema.FloreriaBack.dto.response.InventarioResumenDTO;
import com.sistema.FloreriaBack.dto.response.MovimientoInventarioDTO;
import com.sistema.FloreriaBack.service.InventarioService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/inventario")
@PreAuthorize("hasAnyRole('ADMINISTRADOR', 'OPERARIO')")
public class InventarioController {

    private final InventarioService service;

    public InventarioController(InventarioService service) {
        this.service = service;
    }

    @GetMapping("/resumen")
    public InventarioResumenDTO resumen() {
        return service.resumen();
    }

    @GetMapping
    public List<InventarioItemDTO> listar(@RequestParam(required = false) String estado) {
        return service.listar(estado);
    }

    @GetMapping("/movimientos")
    public List<MovimientoInventarioDTO> movimientos(@RequestParam(required = false) UUID productoId) {
        return service.movimientos(productoId);
    }

    @PostMapping("/entradas")
    public ResponseEntity<MovimientoInventarioDTO> registrarEntrada(@Valid @RequestBody EntradaInventarioRequestDTO dto) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.registrarEntrada(dto));
    }

    @PostMapping("/ajustes")
    @PreAuthorize("hasRole('ADMINISTRADOR')")
    public ResponseEntity<MovimientoInventarioDTO> registrarAjuste(@Valid @RequestBody AjusteInventarioRequestDTO dto) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.registrarAjuste(dto));
    }
}
