package com.sistema.FloreriaBack.service;

import com.sistema.FloreriaBack.dto.response.ReporteVentasDTO;
import com.sistema.FloreriaBack.exception.BusinessRuleException;
import com.sistema.FloreriaBack.mapper.PedidoMapper;
import com.sistema.FloreriaBack.mapper.ProductoMapper;
import com.sistema.FloreriaBack.model.enums.EstadoPedido;
import com.sistema.FloreriaBack.repository.CampanaRepository;
import com.sistema.FloreriaBack.repository.CategoriaRepository;
import com.sistema.FloreriaBack.repository.ColorRepository;
import com.sistema.FloreriaBack.repository.DetallePedidoRepository;
import com.sistema.FloreriaBack.repository.DetalleProductoRepository;
import com.sistema.FloreriaBack.repository.FavoritoRepository;
import com.sistema.FloreriaBack.repository.ItemCotizacionRepository;
import com.sistema.FloreriaBack.repository.OcasionRepository;
import com.sistema.FloreriaBack.repository.PedidoHistorialRepository;
import com.sistema.FloreriaBack.repository.PedidoRepository;
import com.sistema.FloreriaBack.repository.ProductoRepository;
import com.sistema.FloreriaBack.repository.UsuarioRepository;
import com.sistema.FloreriaBack.service.impl.PedidoServiceImpl;
import com.sistema.FloreriaBack.service.impl.ProductoServiceImpl;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Set;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class ConsultasJpqlServiceTest {
    @Mock private PedidoRepository pedidoRepository;
    @Mock private UsuarioRepository usuarioRepository;
    @Mock private ProductoRepository productoRepository;
    @Mock private CategoriaRepository categoriaRepository;
    @Mock private DetallePedidoRepository detallePedidoRepository;
    @Mock private ItemCotizacionRepository itemCotizacionRepository;
    @Mock private DetalleProductoRepository detalleProductoRepository;
    @Mock private FavoritoRepository favoritoRepository;
    @Mock private ColorRepository colorRepository;
    @Mock private OcasionRepository ocasionRepository;
    @Mock private CampanaRepository campanaRepository;
    @Mock private PedidoHistorialRepository historialRepository;
    @Mock private NotificacionService notificacionService;
    @Mock private InventarioService inventarioService;

    private PedidoServiceImpl pedidoService;
    private ProductoServiceImpl productoService;

    @BeforeEach
    void setUp() {
        pedidoService = new PedidoServiceImpl(pedidoRepository, usuarioRepository, productoRepository,
                historialRepository, notificacionService, inventarioService, new PedidoMapper(),
                new CalculadoraPrecios(campanaRepository), 120, 1);
        productoService = new ProductoServiceImpl(
            productoRepository,
            categoriaRepository,
            new ProductoMapper(),
            detallePedidoRepository,
            itemCotizacionRepository,
            detalleProductoRepository,
            favoritoRepository,
            colorRepository,
            ocasionRepository,
            campanaRepository,
            new CalculadoraPrecios(campanaRepository));
    }

    @Test
    @DisplayName("Reporte de ventas: suma y cuenta los pedidos que cuentan como venta")
    void reporteDeVentas_Exitoso() {
        LocalDate inicio = LocalDate.of(2026, 10, 1);
        LocalDate fin = LocalDate.of(2026, 10, 31);
        Set<EstadoPedido> estadosPagados = EstadoPedido.VENTA;
        when(pedidoRepository.sumarVentasPagadasEnRango(any(LocalDateTime.class), any(LocalDateTime.class), eq(estadosPagados)))
                .thenReturn(new BigDecimal("350.50"));
        when(pedidoRepository.contarPedidosPagadosEnRango(any(LocalDateTime.class), any(LocalDateTime.class), eq(estadosPagados)))
                .thenReturn(4L);

        ReporteVentasDTO reporte = pedidoService.reporteDeVentas(inicio, fin);

        assertEquals(4L, reporte.getCantidadPedidos());
        assertEquals(new BigDecimal("350.50"), reporte.getTotalVendido());
        verify(pedidoRepository).sumarVentasPagadasEnRango(
                inicio.atStartOfDay(),
                fin.plusDays(1).atStartOfDay(),
                estadosPagados);
    }

    @Test
    @DisplayName("Reporte de ventas: sin pedidos devuelve total 0 en lugar de null")
    void reporteDeVentas_SinPedidos_DevuelveCero() {
        when(pedidoRepository.sumarVentasPagadasEnRango(any(), any(), any())).thenReturn(null);
        when(pedidoRepository.contarPedidosPagadosEnRango(any(), any(), any())).thenReturn(0L);

        ReporteVentasDTO reporte = pedidoService.reporteDeVentas(LocalDate.now(), LocalDate.now());

        assertEquals(BigDecimal.ZERO, reporte.getTotalVendido());
        assertEquals(0L, reporte.getCantidadPedidos());
    }

    @Test
    @DisplayName("Rango de fechas invertido lanza excepción y no consulta la BD")
    void rangoInvertido_LanzaExcepcion() {
        LocalDate inicio = LocalDate.of(2026, 10, 31);
        LocalDate fin = LocalDate.of(2026, 10, 1);

        assertThrows(BusinessRuleException.class, () -> pedidoService.listarPorRangoDeFechas(inicio, fin));
        verifyNoInteractions(pedidoRepository);
    }

    @Test
    @DisplayName("Búsqueda de productos sin precio máximo usa el tope por defecto")
    void buscarProductos_SinPrecioMaximo() {
        when(productoRepository.buscarPorNombreYPrecioMaximo(eq("rosa"), any(BigDecimal.class))).thenReturn(List.of());

        productoService.buscarPorNombreYPrecioMaximo("  rosa ", null);

        verify(productoRepository).buscarPorNombreYPrecioMaximo("rosa", new BigDecimal("99999999.99"));
    }

    @Test
    @DisplayName("Precio máximo negativo lanza excepción")
    void buscarProductos_PrecioNegativo_LanzaExcepcion() {
        assertThrows(BusinessRuleException.class,
                () -> productoService.buscarPorNombreYPrecioMaximo("rosa", new BigDecimal("-1")));
        verifyNoInteractions(productoRepository);
    }

    @Test
    @DisplayName("Stock bajo con límite negativo lanza excepción")
    void stockBajo_LimiteNegativo_LanzaExcepcion() {
        assertThrows(BusinessRuleException.class, () -> productoService.listarConStockBajo(-1));
        verifyNoInteractions(productoRepository);
    }
}
