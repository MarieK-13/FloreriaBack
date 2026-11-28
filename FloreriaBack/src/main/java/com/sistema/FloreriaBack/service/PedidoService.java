package com.sistema.FloreriaBack.service;

import com.sistema.FloreriaBack.dto.request.CheckoutClienteRequestDTO;
import com.sistema.FloreriaBack.dto.request.PedidoRequestDTO;
import com.sistema.FloreriaBack.dto.request.ReportePagoRequestDTO;
import com.sistema.FloreriaBack.dto.response.PedidoHistorialResponseDTO;
import com.sistema.FloreriaBack.dto.response.PedidoResponseDTO;
import com.sistema.FloreriaBack.dto.response.ReporteVentasDTO;
import com.sistema.FloreriaBack.model.enums.EstadoPedido;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

public interface PedidoService {
    PedidoResponseDTO crear(PedidoRequestDTO dto);

    PedidoResponseDTO crearParaCliente(String emailUsuario, CheckoutClienteRequestDTO dto);

    List<PedidoResponseDTO> listarMisPedidos(String emailUsuario);

    PedidoResponseDTO buscarPorId(UUID id);

    List<PedidoResponseDTO> listar();

    List<PedidoResponseDTO> listarPorUsuario(UUID usuarioId);

    List<PedidoHistorialResponseDTO> historial(UUID id);

    PedidoResponseDTO reportarPago(UUID id, ReportePagoRequestDTO dto);

    PedidoResponseDTO cancelarPorCliente(UUID id);

    PedidoResponseDTO cambiarEstado(UUID id, EstadoPedido nuevoEstado, String codigoRecojo, String motivo);

    void cancelarPorPagoVencido(UUID id);

    void marcarNoRecogido(UUID id);

    List<PedidoResponseDTO> listarPorRangoDeFechas(LocalDate inicio, LocalDate fin);

    ReporteVentasDTO reporteDeVentas(LocalDate inicio, LocalDate fin);
}
