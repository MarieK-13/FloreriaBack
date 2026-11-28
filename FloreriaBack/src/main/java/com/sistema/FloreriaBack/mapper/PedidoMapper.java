package com.sistema.FloreriaBack.mapper;

import com.sistema.FloreriaBack.dto.response.DetallePedidoResponseDTO;
import com.sistema.FloreriaBack.dto.response.PedidoHistorialResponseDTO;
import com.sistema.FloreriaBack.dto.response.PedidoResponseDTO;
import com.sistema.FloreriaBack.model.DetallePedido;
import com.sistema.FloreriaBack.model.Pedido;
import com.sistema.FloreriaBack.model.PedidoHistorial;
import org.springframework.stereotype.Component;

import java.util.List;

@Component
public class PedidoMapper {

    public DetallePedidoResponseDTO toDetalleResponseDTO(DetallePedido d) {
        return new DetallePedidoResponseDTO(
                d.getId(),
                d.getProducto() != null ? d.getProducto().getId() : null,
                d.getProductoNombre(),
                d.getCantidad(),
                d.getPrecioUnitario(),
                d.getSubtotal());
    }

    public PedidoResponseDTO toResponseDTO(Pedido p) {
        return toResponseDTO(p, true);
    }

    public PedidoResponseDTO toResponseDTO(Pedido p, boolean incluirCodigoRecojo) {
        List<DetallePedidoResponseDTO> detalles = p.getDetalles() == null
                ? List.of()
                : p.getDetalles().stream().map(this::toDetalleResponseDTO).toList();

        return PedidoResponseDTO.builder()
                .id(p.getId())
                .fechaPedido(p.getFechaPedido())
                .total(p.getTotal())
                .estado(p.getEstado())
                .estadosSiguientes(p.getEstado() != null ? p.getEstado().siguientes() : null)
                .usuarioId(p.getUsuario() != null ? p.getUsuario().getId() : null)
                .usuarioNombre(p.getUsuario() != null ? p.getUsuario().getNombre() : null)
                .direccionEntrega(p.getDireccionEntrega())
                .instruccionesEntrega(p.getInstruccionesEntrega())
                .fechaRecojo(p.getFechaRecojo())
                .franjaHoraria(p.getFranjaHoraria())
                .nombreRecoge(p.getNombreRecoge())
                .telefonoRecoge(p.getTelefonoRecoge())
                .mensajeTarjeta(p.getMensajeTarjeta())
                .metodoPago(p.getMetodoPago())
                .numeroOperacion(p.getNumeroOperacion())
                .expiraEn(p.getExpiraEn())
                .fechaPagoConfirmado(p.getFechaPagoConfirmado())
                .codigoRecojo(incluirCodigoRecojo ? p.getCodigoRecojo() : null)
                .limiteRecojo(p.getLimiteRecojo())
                .motivoCancelacion(p.getMotivoCancelacion())
                .detalles(detalles)
                .build();
    }

    public PedidoHistorialResponseDTO toHistorialResponseDTO(PedidoHistorial h) {
        return new PedidoHistorialResponseDTO(
                h.getEstadoAnterior(), h.getEstadoNuevo(), h.getUsuarioNombre(), h.getMotivo(), h.getFecha());
    }
}
