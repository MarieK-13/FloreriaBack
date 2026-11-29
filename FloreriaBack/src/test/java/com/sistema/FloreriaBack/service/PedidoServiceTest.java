package com.sistema.FloreriaBack.service;

import com.sistema.FloreriaBack.dto.request.DetallePedidoRequestDTO;
import com.sistema.FloreriaBack.dto.request.PedidoRequestDTO;
import com.sistema.FloreriaBack.dto.request.ReportePagoRequestDTO;
import com.sistema.FloreriaBack.dto.response.PedidoResponseDTO;
import com.sistema.FloreriaBack.exception.BusinessRuleException;
import com.sistema.FloreriaBack.exception.ResourceNotFoundException;
import com.sistema.FloreriaBack.mapper.PedidoMapper;
import com.sistema.FloreriaBack.model.Campana;
import com.sistema.FloreriaBack.model.DetallePedido;
import com.sistema.FloreriaBack.model.Pedido;
import com.sistema.FloreriaBack.model.Producto;
import com.sistema.FloreriaBack.model.Usuario;
import com.sistema.FloreriaBack.model.enums.EstadoPedido;
import com.sistema.FloreriaBack.model.enums.FranjaHoraria;
import com.sistema.FloreriaBack.model.enums.MetodoPago;
import com.sistema.FloreriaBack.repository.CampanaRepository;
import com.sistema.FloreriaBack.repository.PedidoHistorialRepository;
import com.sistema.FloreriaBack.repository.PedidoRepository;
import com.sistema.FloreriaBack.repository.ProductoRepository;
import com.sistema.FloreriaBack.repository.UsuarioRepository;
import com.sistema.FloreriaBack.service.impl.PedidoServiceImpl;
import com.sistema.FloreriaBack.util.FechasPrueba;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.temporal.TemporalAdjusters;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class PedidoServiceTest {
    @Mock
    private PedidoRepository pedidoRepository;
    @Mock
    private UsuarioRepository usuarioRepository;
    @Mock
    private ProductoRepository productoRepository;
    @Mock
    private PedidoHistorialRepository historialRepository;
    @Mock
    private NotificacionService notificacionService;
    @Mock
    private InventarioService inventarioService;
    @Mock
    private CampanaRepository campanaRepository;

    private PedidoServiceImpl pedidoService;
    private Usuario usuario;
    private Producto producto;
    private Pedido pedido;
    private PedidoRequestDTO requestDTO;
    private UUID pedidoId;
    private UUID usuarioId;
    private UUID productoId;

    @BeforeEach
    void setUp() {
        pedidoService = new PedidoServiceImpl(pedidoRepository, usuarioRepository, productoRepository,
                historialRepository, notificacionService, inventarioService, new PedidoMapper(),
                new CalculadoraPrecios(campanaRepository), 120, 1);

        pedidoId = UUID.randomUUID();
        usuarioId = UUID.randomUUID();
        productoId = UUID.randomUUID();

        usuario = Usuario.builder().id(usuarioId).nombre("Carlos Mendoza").email("carlos@example.com").build();

        producto = Producto.builder()
                .id(productoId)
                .nombre("Tulipanes Amarillos")
                .precio(new BigDecimal("30.00"))
                .stock(10)
                .disponible(true)
                .build();

        requestDTO = new PedidoRequestDTO();
        requestDTO.setUsuarioId(usuarioId);
        requestDTO.setFechaRecojo(FechasPrueba.proximoDiaHabil());
        requestDTO.setFranjaHoraria(FranjaHoraria.TARDE);
        requestDTO.setNombreRecoge("Carlos Mendoza");
        requestDTO.setMensajeTarjeta("Feliz cumpleaños");
        requestDTO.setDetalles(List.of(new DetallePedidoRequestDTO(productoId, 2)));

        DetallePedido detalle = DetallePedido.builder()
                .id(UUID.randomUUID())
                .producto(producto)
                .productoNombre("Tulipanes Amarillos")
                .cantidad(2)
                .precioUnitario(new BigDecimal("30.00"))
                .subtotal(new BigDecimal("60.00"))
                .build();

        pedido = Pedido.builder()
                .id(pedidoId)
                .fechaPedido(LocalDateTime.now())
                .usuario(usuario)
                .direccionEntrega("Recojo en tienda")
                .fechaRecojo(FechasPrueba.proximoDiaHabil())
                .estado(EstadoPedido.PENDIENTE_PAGO)
                .expiraEn(LocalDateTime.now().plusHours(2))
                .total(new BigDecimal("60.00"))
                .detalles(new ArrayList<>(List.of(detalle)))
                .build();
        detalle.setPedido(pedido);
    }

    private void conPedidoBloqueado() {
        when(pedidoRepository.buscarPorIdParaActualizar(pedidoId)).thenReturn(Optional.of(pedido));
    }

    @Test
    @DisplayName("Crear: calcula el total, descuenta stock, queda PENDIENTE_PAGO con plazo de 2 horas y notifica")
    void crear_Exitoso() {
        when(usuarioRepository.findById(usuarioId)).thenReturn(Optional.of(usuario));
        when(productoRepository.buscarPorIdParaActualizar(productoId)).thenReturn(Optional.of(producto));
        when(pedidoRepository.save(any(Pedido.class))).thenAnswer(inv -> inv.getArgument(0));

        PedidoResponseDTO resultado = pedidoService.crear(requestDTO);

        ArgumentCaptor<Pedido> captor = ArgumentCaptor.forClass(Pedido.class);
        verify(pedidoRepository).save(captor.capture());
        Pedido guardado = captor.getValue();

        assertEquals(0, new BigDecimal("60.00").compareTo(guardado.getTotal()));
        assertEquals(EstadoPedido.PENDIENTE_PAGO, guardado.getEstado());
        assertEquals("Recojo en tienda", guardado.getDireccionEntrega());
        assertEquals(FranjaHoraria.TARDE, guardado.getFranjaHoraria());
        assertTrue(guardado.getExpiraEn().isAfter(LocalDateTime.now().plusMinutes(119)));
        assertEquals(8, producto.getStock());
        assertEquals(0, new BigDecimal("60.00").compareTo(resultado.getTotal()));
        verify(historialRepository).save(any());
        verify(notificacionService).notificar(eq(usuarioId), eq("Pedido registrado"), anyString(), any());
    }

    @Test
    @DisplayName("Crear: cobra el descuento más alto entre el del producto y el de una campaña activa")
    void crear_ConDescuento_CobraPrecioRebajado() {
        producto.setDescuentoPorcentaje(10);
        Campana campana = Campana.builder().descuentoPorcentaje(20).productos(Set.of(producto)).build();
        when(campanaRepository.buscarActivas(any(LocalDate.class))).thenReturn(List.of(campana));
        when(usuarioRepository.findById(usuarioId)).thenReturn(Optional.of(usuario));
        when(productoRepository.buscarPorIdParaActualizar(productoId)).thenReturn(Optional.of(producto));
        when(pedidoRepository.save(any(Pedido.class))).thenAnswer(inv -> inv.getArgument(0));

        PedidoResponseDTO resultado = pedidoService.crear(requestDTO);

        assertEquals(0, new BigDecimal("24.00").compareTo(resultado.getDetalles().get(0).getPrecioUnitario()));
        assertEquals(0, new BigDecimal("48.00").compareTo(resultado.getTotal()));
    }

    @Test
    @DisplayName("Crear: productos repetidos se suman en una sola línea")
    void crear_ProductoRepetido_UneLineas() {
        requestDTO.setDetalles(List.of(new DetallePedidoRequestDTO(productoId, 2), new DetallePedidoRequestDTO(productoId, 3)));
        when(usuarioRepository.findById(usuarioId)).thenReturn(Optional.of(usuario));
        when(productoRepository.buscarPorIdParaActualizar(productoId)).thenReturn(Optional.of(producto));
        when(pedidoRepository.save(any(Pedido.class))).thenAnswer(inv -> inv.getArgument(0));

        PedidoResponseDTO resultado = pedidoService.crear(requestDTO);

        assertEquals(1, resultado.getDetalles().size());
        assertEquals(5, resultado.getDetalles().get(0).getCantidad());
        assertEquals(5, producto.getStock());
    }

    @Test
    @DisplayName("Crear: fecha de recojo pasada lanza BusinessRuleException")
    void crear_FechaPasada_LanzaExcepcion() {
        requestDTO.setFechaRecojo(LocalDate.now().minusDays(1));
        when(usuarioRepository.findById(usuarioId)).thenReturn(Optional.of(usuario));

        assertThrows(BusinessRuleException.class, () -> pedidoService.crear(requestDTO));
        verify(pedidoRepository, never()).save(any());
    }

    @Test
    @DisplayName("Crear: un domingo lanza BusinessRuleException porque la tienda no atiende")
    void crear_Domingo_LanzaExcepcion() {
        requestDTO.setFechaRecojo(LocalDate.now().with(TemporalAdjusters.next(DayOfWeek.SUNDAY)));
        when(usuarioRepository.findById(usuarioId)).thenReturn(Optional.of(usuario));

        assertThrows(BusinessRuleException.class, () -> pedidoService.crear(requestDTO));
        verify(pedidoRepository, never()).save(any());
    }

    @Test
    @DisplayName("Crear: usuario inexistente lanza ResourceNotFoundException")
    void crear_UsuarioNoEncontrado_LanzaExcepcion() {
        when(usuarioRepository.findById(usuarioId)).thenReturn(Optional.empty());

        assertThrows(ResourceNotFoundException.class, () -> pedidoService.crear(requestDTO));
        verify(pedidoRepository, never()).save(any());
    }

    @Test
    @DisplayName("Crear: producto inexistente lanza ResourceNotFoundException")
    void crear_ProductoNoEncontrado_LanzaExcepcion() {
        when(usuarioRepository.findById(usuarioId)).thenReturn(Optional.of(usuario));
        when(productoRepository.buscarPorIdParaActualizar(productoId)).thenReturn(Optional.empty());

        assertThrows(ResourceNotFoundException.class, () -> pedidoService.crear(requestDTO));
        verify(pedidoRepository, never()).save(any());
    }

    @Test
    @DisplayName("Crear: stock insuficiente lanza BusinessRuleException")
    void crear_StockInsuficiente_LanzaExcepcion() {
        producto.setStock(1);
        when(usuarioRepository.findById(usuarioId)).thenReturn(Optional.of(usuario));
        when(productoRepository.buscarPorIdParaActualizar(productoId)).thenReturn(Optional.of(producto));

        BusinessRuleException ex = assertThrows(BusinessRuleException.class, () -> pedidoService.crear(requestDTO));
        assertTrue(ex.getMessage().contains("Stock insuficiente"));
        verify(pedidoRepository, never()).save(any());
    }

    @Test
    @DisplayName("Reportar pago: pasa a PAGO_POR_VALIDAR y guarda el número de operación")
    void reportarPago_Exitoso() {
        conPedidoBloqueado();

        PedidoResponseDTO resultado = pedidoService.reportarPago(pedidoId, new ReportePagoRequestDTO(MetodoPago.YAPE, " op-123456 "));

        assertEquals(EstadoPedido.PAGO_POR_VALIDAR, resultado.getEstado());
        assertEquals("OP-123456", pedido.getNumeroOperacion());
        assertEquals(MetodoPago.YAPE, pedido.getMetodoPago());
    }

    @Test
    @DisplayName("Reportar pago: con el plazo vencido lanza BusinessRuleException")
    void reportarPago_PlazoVencido_LanzaExcepcion() {
        pedido.setExpiraEn(LocalDateTime.now().minusMinutes(1));
        conPedidoBloqueado();

        assertThrows(BusinessRuleException.class,
                () -> pedidoService.reportarPago(pedidoId, new ReportePagoRequestDTO(MetodoPago.PLIN, "123456")));
        assertEquals(EstadoPedido.PENDIENTE_PAGO, pedido.getEstado());
    }

    @Test
    @DisplayName("Flujo completo: pagado, preparación, listo con código y entrega validando el código")
    void flujoCompleto_HastaEntregado() {
        pedido.setEstado(EstadoPedido.PAGO_POR_VALIDAR);
        conPedidoBloqueado();

        pedidoService.cambiarEstado(pedidoId, EstadoPedido.PAGADO, null, null);
        assertNotNull(pedido.getFechaPagoConfirmado());
        pedidoService.cambiarEstado(pedidoId, EstadoPedido.EN_PREPARACION, null, null);
        PedidoResponseDTO listo = pedidoService.cambiarEstado(pedidoId, EstadoPedido.LISTO_PARA_RECOJO, null, null);

        assertNull(listo.getCodigoRecojo(), "El personal no debe ver el código de recojo");
        assertNotNull(pedido.getCodigoRecojo());
        assertEquals(6, pedido.getCodigoRecojo().length());
        assertEquals(pedido.getFechaRecojo().plusDays(1), pedido.getLimiteRecojo());

        assertThrows(BusinessRuleException.class,
                () -> pedidoService.cambiarEstado(pedidoId, EstadoPedido.ENTREGADO, "XXXXXX", null));

        pedidoService.cambiarEstado(pedidoId, EstadoPedido.ENTREGADO, pedido.getCodigoRecojo().toLowerCase(), null);
        assertEquals(EstadoPedido.ENTREGADO, pedido.getEstado());
        verify(notificacionService).notificar(eq(usuarioId), eq("¡Tu pedido está listo!"), anyString(), eq(pedidoId));
    }

    @Test
    @DisplayName("El personal no puede marcar PAGO_POR_VALIDAR ni saltarse estados")
    void cambiarEstado_TransicionesInvalidas() {
        conPedidoBloqueado();

        assertThrows(BusinessRuleException.class, () -> pedidoService.cambiarEstado(pedidoId, EstadoPedido.PAGO_POR_VALIDAR, null, null));
        assertThrows(BusinessRuleException.class, () -> pedidoService.cambiarEstado(pedidoId, EstadoPedido.PAGADO, null, null));
        assertEquals(EstadoPedido.PENDIENTE_PAGO, pedido.getEstado());
        verify(pedidoRepository, never()).save(any());
    }

    @Test
    @DisplayName("Rechazar el pago vuelve a PENDIENTE_PAGO y reinicia el plazo")
    void rechazarPago_ReiniciaPlazo() {
        pedido.setEstado(EstadoPedido.PAGO_POR_VALIDAR);
        pedido.setExpiraEn(LocalDateTime.now().minusHours(1));
        conPedidoBloqueado();

        pedidoService.cambiarEstado(pedidoId, EstadoPedido.PENDIENTE_PAGO, null, "Operación no encontrada");

        assertEquals(EstadoPedido.PENDIENTE_PAGO, pedido.getEstado());
        assertTrue(pedido.getExpiraEn().isAfter(LocalDateTime.now().plusMinutes(119)));
    }

    @Test
    @DisplayName("Cancelar antes de pagar repone el stock y guarda el motivo")
    void cambiarEstado_Cancelado_RestauraStock() {
        conPedidoBloqueado();
        when(productoRepository.buscarPorIdParaActualizar(productoId)).thenReturn(Optional.of(producto));

        pedidoService.cambiarEstado(pedidoId, EstadoPedido.CANCELADO, null, "Cliente desistió");

        assertEquals(12, producto.getStock());
        assertTrue(producto.getDisponible());
        assertEquals("Cliente desistió", pedido.getMotivoCancelacion());
    }

    @Test
    @DisplayName("Cancelar dos veces no repone el stock de nuevo")
    void cambiarEstado_YaCancelado_NoReponeStockDosVeces() {
        pedido.setEstado(EstadoPedido.CANCELADO);
        conPedidoBloqueado();

        assertThrows(BusinessRuleException.class, () -> pedidoService.cambiarEstado(pedidoId, EstadoPedido.CANCELADO, null, null));
        verify(productoRepository, never()).save(any());
    }

    @Test
    @DisplayName("El cliente solo puede cancelar mientras no haya pagado")
    void cancelarPorCliente_SoloSinPagar() {
        pedido.setEstado(EstadoPedido.PAGO_POR_VALIDAR);
        conPedidoBloqueado();

        assertThrows(BusinessRuleException.class, () -> pedidoService.cancelarPorCliente(pedidoId));
    }

    @Test
    @DisplayName("Pago vencido: el sistema cancela y repone el stock")
    void cancelarPorPagoVencido_Cancela() {
        pedido.setExpiraEn(LocalDateTime.now().minusMinutes(5));
        conPedidoBloqueado();
        when(productoRepository.buscarPorIdParaActualizar(productoId)).thenReturn(Optional.of(producto));

        pedidoService.cancelarPorPagoVencido(pedidoId);

        assertEquals(EstadoPedido.CANCELADO, pedido.getEstado());
        assertEquals(12, producto.getStock());
    }

    @Test
    @DisplayName("Pago vencido: si el cliente ya informó el pago no se cancela")
    void cancelarPorPagoVencido_ConPagoInformado_NoCancela() {
        pedido.setEstado(EstadoPedido.PAGO_POR_VALIDAR);
        pedido.setExpiraEn(LocalDateTime.now().minusMinutes(5));
        conPedidoBloqueado();

        pedidoService.cancelarPorPagoVencido(pedidoId);

        assertEquals(EstadoPedido.PAGO_POR_VALIDAR, pedido.getEstado());
        verify(pedidoRepository, never()).save(any());
    }

    @Test
    @DisplayName("No recogido: pasa a NO_RECOGIDO sin reponer stock")
    void marcarNoRecogido_NoReponeStock() {
        pedido.setEstado(EstadoPedido.LISTO_PARA_RECOJO);
        pedido.setLimiteRecojo(LocalDate.now().minusDays(1));
        conPedidoBloqueado();

        pedidoService.marcarNoRecogido(pedidoId);

        assertEquals(EstadoPedido.NO_RECOGIDO, pedido.getEstado());
        verify(productoRepository, never()).save(any());
    }

    @Test
    @DisplayName("Buscar por ID existente")
    void buscarPorId_Exitoso() {
        when(pedidoRepository.findById(pedidoId)).thenReturn(Optional.of(pedido));

        assertEquals(pedidoId, pedidoService.buscarPorId(pedidoId).getId());
    }

    @Test
    @DisplayName("Buscar por ID inexistente lanza ResourceNotFoundException")
    void buscarPorId_NoEncontrado_LanzaExcepcion() {
        when(pedidoRepository.findById(pedidoId)).thenReturn(Optional.empty());

        assertThrows(ResourceNotFoundException.class, () -> pedidoService.buscarPorId(pedidoId));
    }

    @Test
    @DisplayName("Listar todos los pedidos")
    void listar_Exitoso() {
        when(pedidoRepository.findAll()).thenReturn(List.of(pedido));

        assertEquals(1, pedidoService.listar().size());
    }

    @Test
    @DisplayName("Listar por usuario inexistente lanza ResourceNotFoundException")
    void listarPorUsuario_UsuarioNoEncontrado_LanzaExcepcion() {
        when(usuarioRepository.existsById(usuarioId)).thenReturn(false);

        assertThrows(ResourceNotFoundException.class, () -> pedidoService.listarPorUsuario(usuarioId));
        verify(pedidoRepository, never()).findByUsuarioId(any());
    }
}
