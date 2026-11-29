package com.sistema.FloreriaBack.controller;

import com.sistema.FloreriaBack.dto.response.DetallePedidoResponseDTO;
import com.sistema.FloreriaBack.dto.response.PedidoResponseDTO;
import com.sistema.FloreriaBack.exception.BusinessRuleException;
import com.sistema.FloreriaBack.exception.GlobalExceptionHandler;
import com.sistema.FloreriaBack.exception.ResourceNotFoundException;
import com.sistema.FloreriaBack.model.enums.EstadoPedido;
import com.sistema.FloreriaBack.model.enums.FranjaHoraria;
import com.sistema.FloreriaBack.service.PedidoService;
import com.sistema.FloreriaBack.util.FechasPrueba;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.hasSize;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.ArgumentMatchers.isNull;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@ExtendWith(MockitoExtension.class)
class PedidoControllerTest {
    private MockMvc mockMvc;

    @Mock
    private PedidoService pedidoService;

    @InjectMocks
    private PedidoController pedidoController;

    private PedidoResponseDTO responseDTO;
    private UUID pedidoId;
    private UUID usuarioId;
    private UUID productoId;

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders.standaloneSetup(pedidoController)
                .setControllerAdvice(new GlobalExceptionHandler())
                .build();

        pedidoId = UUID.randomUUID();
        usuarioId = UUID.randomUUID();
        productoId = UUID.randomUUID();

        responseDTO = PedidoResponseDTO.builder()
                .id(pedidoId)
                .fechaPedido(LocalDateTime.now())
                .total(new BigDecimal("60.00"))
                .estado(EstadoPedido.PENDIENTE_PAGO)
                .usuarioId(usuarioId)
                .usuarioNombre("Carlos Mendoza")
                .fechaRecojo(FechasPrueba.proximoDiaHabil())
                .franjaHoraria(FranjaHoraria.TARDE)
                .nombreRecoge("Carlos Mendoza")
                .detalles(List.of(new DetallePedidoResponseDTO(UUID.randomUUID(), productoId, "Tulipanes Amarillos",
                        2, new BigDecimal("30.00"), new BigDecimal("60.00"))))
                .build();
    }

    private String crearRequestJson() {
        return """
                {
                    "usuarioId": "%s",
                    "fechaRecojo": "%s",
                    "franjaHoraria": "TARDE",
                    "nombreRecoge": "Carlos Mendoza",
                    "detalles": [ { "productoId": "%s", "cantidad": 2 } ]
                }
                """.formatted(usuarioId, FechasPrueba.proximoDiaHabil(), productoId);
    }

    @Test
    @DisplayName("POST /api/pedidos - crea el pedido y retorna 201")
    void crear_Exitoso() throws Exception {
        when(pedidoService.crear(any())).thenReturn(responseDTO);

        mockMvc.perform(post("/api/pedidos").contentType(MediaType.APPLICATION_JSON).content(crearRequestJson()))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value(pedidoId.toString()))
                .andExpect(jsonPath("$.estado").value("PENDIENTE_PAGO"))
                .andExpect(jsonPath("$.franjaHoraria").value("TARDE"));
    }

    @Test
    @DisplayName("POST /api/pedidos - DTO vacío retorna 400 con los campos obligatorios")
    void crear_ValidacionFallida_Retorna400() throws Exception {
        mockMvc.perform(post("/api/pedidos").contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errores.usuarioId").exists())
                .andExpect(jsonPath("$.errores.fechaRecojo").exists())
                .andExpect(jsonPath("$.errores.franjaHoraria").exists())
                .andExpect(jsonPath("$.errores.nombreRecoge").exists())
                .andExpect(jsonPath("$.errores.detalles").exists());

        verify(pedidoService, never()).crear(any());
    }

    @Test
    @DisplayName("POST /api/pedidos - stock insuficiente retorna 400")
    void crear_StockInsuficiente_Retorna400() throws Exception {
        when(pedidoService.crear(any())).thenThrow(new BusinessRuleException("Stock insuficiente para \"X\". Disponible: 1"));

        mockMvc.perform(post("/api/pedidos").contentType(MediaType.APPLICATION_JSON).content(crearRequestJson()))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.mensaje", containsString("Stock insuficiente")));
    }

    @Test
    @DisplayName("POST /api/pedidos - JSON mal formado retorna 400")
    void crear_JsonMalFormado_Retorna400ConMensaje() throws Exception {
        mockMvc.perform(post("/api/pedidos").contentType(MediaType.APPLICATION_JSON).content("{json-invalido"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.mensaje").value("El cuerpo de la solicitud no es válido"));
    }

    @Test
    @DisplayName("GET /api/pedidos - lista todos")
    void listar_Exitoso() throws Exception {
        when(pedidoService.listar()).thenReturn(List.of(responseDTO));

        mockMvc.perform(get("/api/pedidos"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)));
    }

    @Test
    @DisplayName("GET /api/pedidos/{id} - inexistente retorna 404")
    void buscarPorId_NoEncontrado_Retorna404() throws Exception {
        when(pedidoService.buscarPorId(pedidoId)).thenThrow(new ResourceNotFoundException("Pedido no encontrado"));

        mockMvc.perform(get("/api/pedidos/{id}", pedidoId))
                .andExpect(status().isNotFound());
    }

    @Test
    @DisplayName("POST /api/pedidos/{id}/pago - informa el pago")
    void reportarPago_Exitoso() throws Exception {
        responseDTO.setEstado(EstadoPedido.PAGO_POR_VALIDAR);
        when(pedidoService.reportarPago(eq(pedidoId), any())).thenReturn(responseDTO);

        mockMvc.perform(post("/api/pedidos/{id}/pago", pedidoId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"metodoPago\":\"YAPE\",\"numeroOperacion\":\"123456\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.estado").value("PAGO_POR_VALIDAR"));
    }

    @Test
    @DisplayName("POST /api/pedidos/{id}/pago - sin número de operación retorna 400")
    void reportarPago_SinOperacion_Retorna400() throws Exception {
        mockMvc.perform(post("/api/pedidos/{id}/pago", pedidoId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"metodoPago\":\"YAPE\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errores.numeroOperacion").exists());

        verify(pedidoService, never()).reportarPago(any(), any());
    }

    @Test
    @DisplayName("PATCH /api/pedidos/{id}/estado - entrega con código")
    void cambiarEstado_Exitoso() throws Exception {
        responseDTO.setEstado(EstadoPedido.ENTREGADO);
        when(pedidoService.cambiarEstado(eq(pedidoId), eq(EstadoPedido.ENTREGADO), eq("ABC234"), isNull()))
                .thenReturn(responseDTO);

        mockMvc.perform(patch("/api/pedidos/{id}/estado", pedidoId)
                        .param("nuevoEstado", "ENTREGADO")
                        .param("codigo", "ABC234"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.estado").value("ENTREGADO"));
    }

    @Test
    @DisplayName("PATCH /api/pedidos/{id}/estado - enum inválido retorna 400")
    void cambiarEstado_EnumInvalido_Retorna400ConMensaje() throws Exception {
        mockMvc.perform(patch("/api/pedidos/{id}/estado", pedidoId).param("nuevoEstado", "XYZ"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.mensaje", containsString("nuevoEstado")));
    }

    @Test
    @DisplayName("PATCH /api/pedidos/{id}/estado - sin nuevoEstado retorna 400")
    void cambiarEstado_SinParametro_Retorna400ConMensaje() throws Exception {
        mockMvc.perform(patch("/api/pedidos/{id}/estado", pedidoId))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.mensaje", containsString("nuevoEstado")));
    }
}
