package com.sistema.FloreriaBack.service;

import com.sistema.FloreriaBack.dto.response.DashboardFinancieroDTO;
import com.sistema.FloreriaBack.dto.response.DashboardOperativoDTO;
import com.sistema.FloreriaBack.dto.response.InventarioResumenDTO;
import com.sistema.FloreriaBack.model.Pedido;
import com.sistema.FloreriaBack.model.Usuario;
import com.sistema.FloreriaBack.model.enums.EstadoCotizacion;
import com.sistema.FloreriaBack.model.enums.EstadoPedido;
import com.sistema.FloreriaBack.model.enums.RolUsuario;
import com.sistema.FloreriaBack.repository.CotizacionRepository;
import com.sistema.FloreriaBack.repository.DetallePedidoRepository;
import com.sistema.FloreriaBack.repository.MovimientoInventarioRepository;
import com.sistema.FloreriaBack.repository.PedidoRepository;
import com.sistema.FloreriaBack.repository.UsuarioRepository;
import com.sistema.FloreriaBack.service.impl.DashboardServiceImpl;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.List;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class DashboardServiceTest {

    @Mock private PedidoRepository pedidoRepository;
    @Mock private DetallePedidoRepository detallePedidoRepository;
    @Mock private UsuarioRepository usuarioRepository;
    @Mock private CotizacionRepository cotizacionRepository;
    @Mock private MovimientoInventarioRepository movimientoRepository;
    @Mock private InventarioService inventarioService;
    @Mock private FestividadService festividadService;

    private DashboardServiceImpl service;

    @BeforeEach
    void setUp() {
        service = new DashboardServiceImpl(pedidoRepository, detallePedidoRepository, usuarioRepository,
                cotizacionRepository, movimientoRepository, inventarioService, festividadService);
    }

    @Test
    @DisplayName("Operativo: incluye personalizados pendientes y últimos pedidos con nombre de cliente")
    void operativo_IncluyePersonalizadosYUltimosPedidos() {
        Usuario cliente = Usuario.builder().id(UUID.randomUUID()).nombre("Ana").apellidos("Pérez").build();
        Pedido pedido = Pedido.builder().id(UUID.randomUUID()).usuario(cliente).estado(EstadoPedido.PAGADO)
                .total(new BigDecimal("85.00")).fechaPedido(LocalDateTime.now()).build();

        when(pedidoRepository.contarPorEstadoEnRango(any(), any()))
                .thenReturn(List.<Object[]>of(new Object[]{EstadoPedido.PAGADO, 3L}));
        when(pedidoRepository.findByFechaRecojoAndEstadoInOrderByFranjaHorariaAsc(any(), anySet())).thenReturn(List.of());
        when(cotizacionRepository.countByEstado(EstadoCotizacion.PENDIENTE)).thenReturn(2L);
        when(inventarioService.resumen()).thenReturn(new InventarioResumenDTO(10, 8, 1, 1, List.of()));
        when(festividadService.proximas(3)).thenReturn(List.of());
        when(pedidoRepository.findTop6ByOrderByFechaPedidoDesc()).thenReturn(List.of(pedido));

        DashboardOperativoDTO dto = service.operativo();

        assertEquals(3L, dto.pedidosHoy().get(EstadoPedido.PAGADO));
        assertEquals(0L, dto.pedidosHoy().get(EstadoPedido.CANCELADO));
        assertEquals(2L, dto.personalizadosPendientes());
        assertEquals(1, dto.ultimosPedidos().size());
        assertEquals("Ana Pérez", dto.ultimosPedidos().get(0).cliente());
    }

    @Test
    @DisplayName("Financiero: suma solo ventas, calcula ticket y cuenta clientes nuevos del mes")
    void financiero_CalculaPeriodosYClientesNuevos() {
        LocalDateTime ahora = LocalDateTime.now(ZoneId.of("America/Lima"));
        when(pedidoRepository.ventasEnRango(any(), any(), eq(EstadoPedido.VENTA))).thenReturn(List.of(
                new Object[]{ahora, new BigDecimal("100.00")},
                new Object[]{ahora, new BigDecimal("50.00")}));
        when(detallePedidoRepository.productosMasVendidos(any(), any(), anySet(), any())).thenReturn(List.of());
        when(detallePedidoRepository.ventasPorCategoria(any(), any(), anySet())).thenReturn(List.of());
        when(usuarioRepository.countByRolAndActivoTrue(RolUsuario.CLIENTE)).thenReturn(40L);
        when(usuarioRepository.countByRolAndFechaRegistroGreaterThanEqual(eq(RolUsuario.CLIENTE), any())).thenReturn(5L);
        when(movimientoRepository.sumarCompras(any(), any())).thenReturn(new BigDecimal("60.00"));

        DashboardFinancieroDTO dto = service.financiero();

        assertEquals(0, new BigDecimal("150.00").compareTo(dto.hoy().ingresos()));
        assertEquals(2, dto.hoy().pedidos());
        assertEquals(0, new BigDecimal("75.00").compareTo(dto.hoy().ticketPromedio()));
        assertEquals(30, dto.serieUltimos30Dias().size());
        assertEquals(40L, dto.clientesActivos());
        assertEquals(5L, dto.clientesNuevosMes());
        assertNull(dto.categoriaMasVendidaMes());
        assertEquals(0, new BigDecimal("60.00").compareTo(dto.rentabilidadMes().compras()));
        assertEquals(0, new BigDecimal("90.00").compareTo(dto.rentabilidadMes().ganancia()));
        assertEquals(60.0, dto.rentabilidadMes().margenPct());
    }
}
