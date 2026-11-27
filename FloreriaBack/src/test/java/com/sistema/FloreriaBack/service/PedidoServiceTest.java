package com.sistema.FloreriaBack.service;

import com.sistema.FloreriaBack.dto.request.DetallePedidoRequestDTO;
import com.sistema.FloreriaBack.dto.request.PedidoRequestDTO;
import com.sistema.FloreriaBack.dto.response.PedidoResponseDTO;
import com.sistema.FloreriaBack.exception.BusinessRuleException;
import com.sistema.FloreriaBack.exception.ResourceNotFoundException;
import com.sistema.FloreriaBack.mapper.PedidoMapper;
import com.sistema.FloreriaBack.model.*;
import com.sistema.FloreriaBack.model.enums.EstadoPedido;
import com.sistema.FloreriaBack.repository.*;
import com.sistema.FloreriaBack.service.impl.PedidoServiceImpl;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.*;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class PedidoServiceTest {

    @Mock
    private PedidoRepository pedidoRepository;

    @Mock
    private UsuarioRepository usuarioRepository;

    @Mock
    private ProductoRepository productoRepository;
    private PedidoMapper pedidoMapper;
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
        pedidoMapper = new PedidoMapper();
        pedidoService = new PedidoServiceImpl(
                pedidoRepository,
                usuarioRepository,
                productoRepository,
                pedidoMapper);

        pedidoId = UUID.randomUUID();
        usuarioId = UUID.randomUUID();
        productoId = UUID.randomUUID();

        usuario = Usuario.builder()
                .id(usuarioId)
                .nombre("Carlos Mendoza")
                .email("carlos@example.com")
                .build();

        producto = Producto.builder()
                .id(productoId)
                .nombre("Tulipanes Amarillos")
                .precio(new BigDecimal("30.00"))
                .stock(10)
                .disponible(true)
                .build();

        DetallePedidoRequestDTO detalleDto = new DetallePedidoRequestDTO(productoId, 2);

        requestDTO = new PedidoRequestDTO();
        requestDTO.setUsuarioId(usuarioId);
        requestDTO.setDireccionEntrega("Av. Principal 123");
        requestDTO.setInstruccionesEntrega("Dejar en recepción");
        requestDTO.setDetalles(List.of(detalleDto));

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
                .direccionEntrega("Av. Principal 123")
                .instruccionesEntrega("Dejar en recepción")
                .estado(EstadoPedido.PENDIENTE)
                .total(new BigDecimal("60.00"))
                .detalles(new ArrayList<>(List.of(detalle)))
                .build();

        detalle.setPedido(pedido);
    }

    @Test
    @DisplayName("Debe crear un pedido calculando el total con el precio real y descontando el stock")
    void crear_Exitoso() {
        when(usuarioRepository.findById(usuarioId)).thenReturn(Optional.of(usuario));
        when(productoRepository.buscarPorIdParaActualizar(productoId)).thenReturn(Optional.of(producto));
        when(pedidoRepository.save(any(Pedido.class))).thenAnswer(inv -> inv.getArgument(0));

        PedidoResponseDTO resultado = pedidoService.crear(requestDTO);

        ArgumentCaptor<Pedido> captor = ArgumentCaptor.forClass(Pedido.class);
        verify(pedidoRepository).save(captor.capture());
        Pedido guardado = captor.getValue();

        assertEquals(0, new BigDecimal("60.00").compareTo(guardado.getTotal()));
        assertEquals(EstadoPedido.PENDIENTE, guardado.getEstado());
        assertEquals(usuario, guardado.getUsuario());
        assertEquals(1, guardado.getDetalles().size());

        DetallePedido detalleGuardado = guardado.getDetalles().get(0);
        assertEquals("Tulipanes Amarillos", detalleGuardado.getProductoNombre());
        assertEquals(2, detalleGuardado.getCantidad());
        assertEquals(0, new BigDecimal("30.00").compareTo(detalleGuardado.getPrecioUnitario()));
        assertEquals(0, new BigDecimal("60.00").compareTo(detalleGuardado.getSubtotal()));

        assertEquals(8, producto.getStock());
        verify(productoRepository, times(1)).save(producto);

        assertEquals(0, new BigDecimal("60.00").compareTo(resultado.getTotal()));
    }

    @Test
    @DisplayName("El flujo de recojo exige pagar en tienda después de que el pedido esté listo")
    void cambiarEstado_FlujoDeRecojoYPagoEnTienda() {
        when(pedidoRepository.buscarPorIdParaActualizar(pedidoId)).thenReturn(Optional.of(pedido));
        when(pedidoRepository.save(any(Pedido.class))).thenAnswer(inv -> inv.getArgument(0));

        assertThrows(
                BusinessRuleException.class,
                () -> pedidoService.cambiarEstado(pedidoId, EstadoPedido.PAGADO));
        assertEquals(EstadoPedido.PENDIENTE, pedido.getEstado());

        for (EstadoPedido estado : List.of(
                EstadoPedido.EN_PREPARACION,
                EstadoPedido.EN_CAMINO,
                EstadoPedido.PAGADO,
                EstadoPedido.ENTREGADO)) {
            pedidoService.cambiarEstado(pedidoId, estado);
        }

        assertEquals(EstadoPedido.ENTREGADO, pedido.getEstado());
        verify(pedidoRepository, times(4)).save(pedido);
    }

    @Test
    @DisplayName("Debe lanzar ResourceNotFoundException si el usuario no existe")
    void crear_UsuarioNoEncontrado_LanzaExcepcion() {
        when(usuarioRepository.findById(usuarioId)).thenReturn(Optional.empty());

        assertThrows(ResourceNotFoundException.class,
                () -> pedidoService.crear(requestDTO));

        verify(pedidoRepository, never()).save(any());
    }

    @Test
    @DisplayName("Debe lanzar ResourceNotFoundException si un producto del pedido no existe")
    void crear_ProductoNoEncontrado_LanzaExcepcion() {
        when(usuarioRepository.findById(usuarioId)).thenReturn(Optional.of(usuario));
        when(productoRepository.buscarPorIdParaActualizar(productoId)).thenReturn(Optional.empty());

        assertThrows(ResourceNotFoundException.class,
                () -> pedidoService.crear(requestDTO));

        verify(pedidoRepository, never()).save(any());
    }

    @Test
    @DisplayName("Debe lanzar BusinessRuleException cuando el stock es insuficiente")
    void crear_StockInsuficiente_LanzaExcepcion() {
        producto.setStock(1);
        when(usuarioRepository.findById(usuarioId)).thenReturn(Optional.of(usuario));
        when(productoRepository.buscarPorIdParaActualizar(productoId)).thenReturn(Optional.of(producto));

        BusinessRuleException ex = assertThrows(BusinessRuleException.class,
                () -> pedidoService.crear(requestDTO));

        assertTrue(ex.getMessage().contains("Stock insuficiente"));
        verify(pedidoRepository, never()).save(any());
    }

    @Test
    @DisplayName("Debe buscar un pedido por ID exitosamente")
    void buscarPorId_Exitoso() {
        when(pedidoRepository.findById(pedidoId)).thenReturn(Optional.of(pedido));

        PedidoResponseDTO resultado = pedidoService.buscarPorId(pedidoId);

        assertNotNull(resultado);
        assertEquals(pedidoId, resultado.getId());

        verify(pedidoRepository, times(1)).findById(pedidoId);
    }

    @Test
    @DisplayName("Debe lanzar ResourceNotFoundException al buscar por ID inexistente")
    void buscarPorId_NoEncontrado_LanzaExcepcion() {
        when(pedidoRepository.findById(pedidoId)).thenReturn(Optional.empty());

        assertThrows(ResourceNotFoundException.class,
                () -> pedidoService.buscarPorId(pedidoId));

        verify(pedidoRepository, times(1)).findById(pedidoId);
    }

    @Test
    @DisplayName("Debe listar todos los pedidos")
    void listar_Exitoso() {
        when(pedidoRepository.findAll()).thenReturn(List.of(pedido));

        List<PedidoResponseDTO> resultado = pedidoService.listar();

        assertNotNull(resultado);
        assertEquals(1, resultado.size());

        verify(pedidoRepository, times(1)).findAll();
    }

    @Test
    @DisplayName("Debe listar pedidos por usuario exitosamente")
    void listarPorUsuario_Exitoso() {
        when(usuarioRepository.existsById(usuarioId)).thenReturn(true);
        when(pedidoRepository.findByUsuarioId(usuarioId)).thenReturn(List.of(pedido));

        List<PedidoResponseDTO> resultado = pedidoService.listarPorUsuario(usuarioId);

        assertNotNull(resultado);
        assertEquals(1, resultado.size());

        verify(usuarioRepository, times(1)).existsById(usuarioId);
        verify(pedidoRepository, times(1)).findByUsuarioId(usuarioId);
    }

    @Test
    @DisplayName("Debe lanzar ResourceNotFoundException al listar pedidos de un usuario inexistente")
    void listarPorUsuario_UsuarioNoEncontrado_LanzaExcepcion() {
        when(usuarioRepository.existsById(usuarioId)).thenReturn(false);

        assertThrows(ResourceNotFoundException.class,
                () -> pedidoService.listarPorUsuario(usuarioId));

        verify(pedidoRepository, never()).findByUsuarioId(any());
    }

    @Test
    @DisplayName("Debe cambiar el estado del pedido a CANCELADO y restaurar el stock del producto")
    void cambiarEstado_Cancelado_RestauraStock() {
        when(pedidoRepository.buscarPorIdParaActualizar(pedidoId)).thenReturn(Optional.of(pedido));
        when(productoRepository.buscarPorIdParaActualizar(productoId)).thenReturn(Optional.of(producto));
        when(pedidoRepository.save(any(Pedido.class))).thenReturn(pedido);

        PedidoResponseDTO resultado = pedidoService.cambiarEstado(pedidoId, EstadoPedido.CANCELADO);

        assertNotNull(resultado);
        verify(productoRepository, times(1)).save(producto);
        assertEquals(12, producto.getStock()); // 10 original + 2 devueltos al cancelar
        assertTrue(producto.getDisponible());
    }

    @Test
    @DisplayName("Debe restaurar disponibilidad a true al cancelar pedido si el producto estaba agotado")
    void cambiarEstado_Cancelado_RestauraDisponibilidadSiEstabaAgotado() {
        producto.setStock(0);
        producto.setDisponible(false);
        when(pedidoRepository.buscarPorIdParaActualizar(pedidoId)).thenReturn(Optional.of(pedido));
        when(productoRepository.buscarPorIdParaActualizar(productoId)).thenReturn(Optional.of(producto));
        when(pedidoRepository.save(any(Pedido.class))).thenReturn(pedido);

        PedidoResponseDTO resultado = pedidoService.cambiarEstado(pedidoId, EstadoPedido.CANCELADO);

        assertNotNull(resultado);
        verify(productoRepository, times(1)).save(producto);
        assertEquals(2, producto.getStock());
        assertTrue(producto.getDisponible(), "El producto debe volver a estar disponible tras restaurar stock");
    }

    @Test
    @DisplayName("Cancelar un pedido ya cancelado lanza BusinessRuleException y no repone stock")
    void cambiarEstado_YaCancelado_NoReponeStockDosVeces() {
        pedido.setEstado(EstadoPedido.CANCELADO);
        when(pedidoRepository.buscarPorIdParaActualizar(pedidoId)).thenReturn(Optional.of(pedido));

        assertThrows(BusinessRuleException.class,
                () -> pedidoService.cambiarEstado(pedidoId, EstadoPedido.CANCELADO));

        verify(productoRepository, never()).buscarPorIdParaActualizar(any());
        verify(productoRepository, never()).save(any());
        verify(pedidoRepository, never()).save(any());
    }
}