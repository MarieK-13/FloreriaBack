package com.sistema.FloreriaBack.dto.response;

import com.sistema.FloreriaBack.model.enums.EstadoPedido;
import com.sistema.FloreriaBack.model.enums.FranjaHoraria;
import com.sistema.FloreriaBack.model.enums.MetodoPago;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Set;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PedidoResponseDTO {
    private UUID id;
    private LocalDateTime fechaPedido;
    private BigDecimal total;
    private EstadoPedido estado;
    private Set<EstadoPedido> estadosSiguientes;
    private UUID usuarioId;
    private String usuarioNombre;
    private String direccionEntrega;
    private String instruccionesEntrega;
    private LocalDate fechaRecojo;
    private FranjaHoraria franjaHoraria;
    private String nombreRecoge;
    private String telefonoRecoge;
    private String mensajeTarjeta;
    private MetodoPago metodoPago;
    private String numeroOperacion;
    private LocalDateTime expiraEn;
    private LocalDateTime fechaPagoConfirmado;
    private String codigoRecojo;
    private LocalDate limiteRecojo;
    private String motivoCancelacion;
    private List<DetallePedidoResponseDTO> detalles;
}
