package com.sistema.FloreriaBack.controller;

import com.sistema.FloreriaBack.dto.request.CheckoutClienteRequestDTO;
import com.sistema.FloreriaBack.dto.request.PedidoRequestDTO;
import com.sistema.FloreriaBack.dto.request.ReportePagoRequestDTO;
import com.sistema.FloreriaBack.dto.response.PedidoHistorialResponseDTO;
import com.sistema.FloreriaBack.dto.response.PedidoResponseDTO;
import com.sistema.FloreriaBack.dto.response.ReporteVentasDTO;
import com.sistema.FloreriaBack.model.enums.EstadoPedido;
import com.sistema.FloreriaBack.service.PedidoService;
import jakarta.validation.Valid;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/pedidos")
public class PedidoController {

    private final PedidoService pedidoService;

    public PedidoController(PedidoService pedidoService) {
        this.pedidoService = pedidoService;
    }

    @PostMapping
    @PreAuthorize("@seguridad.puedeActuarComo(#dto.usuarioId)")
    public ResponseEntity<PedidoResponseDTO> crear(@Valid @RequestBody PedidoRequestDTO dto) {
        return ResponseEntity.status(HttpStatus.CREATED).body(pedidoService.crear(dto));
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMINISTRADOR', 'OPERARIO')")
    public List<PedidoResponseDTO> listar() {
        return pedidoService.listar();
    }

    @PostMapping("/mis-pedidos")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<PedidoResponseDTO> crearMiPedido(@Valid @RequestBody CheckoutClienteRequestDTO dto,
                                                           Authentication auth) {
        return ResponseEntity.status(HttpStatus.CREATED).body(pedidoService.crearParaCliente(auth.getName(), dto));
    }

    @GetMapping("/mis-pedidos")
    @PreAuthorize("isAuthenticated()")
    public List<PedidoResponseDTO> listarMisPedidos(Authentication auth) {
        return pedidoService.listarMisPedidos(auth.getName());
    }

    @GetMapping("/{id}")
    @PreAuthorize("@seguridad.puedeVerPedido(#id)")
    public PedidoResponseDTO buscarPorId(@PathVariable UUID id) {
        return pedidoService.buscarPorId(id);
    }

    @GetMapping("/{id}/historial")
    @PreAuthorize("@seguridad.puedeVerPedido(#id)")
    public List<PedidoHistorialResponseDTO> historial(@PathVariable UUID id) {
        return pedidoService.historial(id);
    }

    @PostMapping("/{id}/pago")
    @PreAuthorize("@seguridad.puedeVerPedido(#id)")
    public PedidoResponseDTO reportarPago(@PathVariable UUID id, @Valid @RequestBody ReportePagoRequestDTO dto) {
        return pedidoService.reportarPago(id, dto);
    }

    @PostMapping("/{id}/cancelar")
    @PreAuthorize("@seguridad.puedeVerPedido(#id)")
    public PedidoResponseDTO cancelar(@PathVariable UUID id) {
        return pedidoService.cancelarPorCliente(id);
    }

    @GetMapping("/usuario/{usuarioId}")
    @PreAuthorize("@seguridad.puedeActuarComo(#usuarioId)")
    public List<PedidoResponseDTO> listarPorUsuario(@PathVariable UUID usuarioId) {
        return pedidoService.listarPorUsuario(usuarioId);
    }

    @PatchMapping("/{id}/estado")
    @PreAuthorize("hasAnyRole('ADMINISTRADOR', 'OPERARIO')")
    public PedidoResponseDTO cambiarEstado(@PathVariable UUID id,
                                           @RequestParam EstadoPedido nuevoEstado,
                                           @RequestParam(required = false) String codigo,
                                           @RequestParam(required = false) String motivo) {
        return pedidoService.cambiarEstado(id, nuevoEstado, codigo, motivo);
    }

    @GetMapping("/reportes/rango")
    @PreAuthorize("hasRole('ADMINISTRADOR')")
    public List<PedidoResponseDTO> listarPorRangoDeFechas(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate inicio,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fin) {
        return pedidoService.listarPorRangoDeFechas(inicio, fin);
    }

    @GetMapping("/reportes/ventas")
    @PreAuthorize("hasRole('ADMINISTRADOR')")
    public ReporteVentasDTO reporteDeVentas(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate inicio,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fin) {
        return pedidoService.reporteDeVentas(inicio, fin);
    }
}
