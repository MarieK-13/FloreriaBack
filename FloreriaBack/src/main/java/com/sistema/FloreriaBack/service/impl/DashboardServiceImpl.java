package com.sistema.FloreriaBack.service.impl;

import com.sistema.FloreriaBack.dto.response.DashboardFinancieroDTO;
import com.sistema.FloreriaBack.dto.response.DashboardFinancieroDTO.CategoriaVendida;
import com.sistema.FloreriaBack.dto.response.DashboardFinancieroDTO.Periodo;
import com.sistema.FloreriaBack.dto.response.DashboardFinancieroDTO.ProductoVendido;
import com.sistema.FloreriaBack.dto.response.DashboardFinancieroDTO.PuntoSerie;
import com.sistema.FloreriaBack.dto.response.DashboardFinancieroDTO.VentaMes;
import com.sistema.FloreriaBack.dto.response.DashboardOperativoDTO;
import com.sistema.FloreriaBack.model.Pedido;
import com.sistema.FloreriaBack.model.enums.EstadoCotizacion;
import com.sistema.FloreriaBack.model.enums.EstadoPedido;
import com.sistema.FloreriaBack.model.enums.RolUsuario;
import com.sistema.FloreriaBack.repository.CotizacionRepository;
import com.sistema.FloreriaBack.repository.DetallePedidoRepository;
import com.sistema.FloreriaBack.repository.MovimientoInventarioRepository;
import com.sistema.FloreriaBack.repository.PedidoRepository;
import com.sistema.FloreriaBack.repository.UsuarioRepository;
import com.sistema.FloreriaBack.service.DashboardService;
import com.sistema.FloreriaBack.service.FestividadService;
import com.sistema.FloreriaBack.service.InventarioService;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.YearMonth;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.EnumMap;
import java.util.EnumSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

@Service
public class DashboardServiceImpl implements DashboardService {

    private static final ZoneId ZONA = ZoneId.of("America/Lima");
    private static final Set<EstadoPedido> RECOJO_PENDIENTE =
            EnumSet.of(EstadoPedido.PAGADO, EstadoPedido.EN_PREPARACION, EstadoPedido.LISTO_PARA_RECOJO);

    private final PedidoRepository pedidoRepository;
    private final DetallePedidoRepository detallePedidoRepository;
    private final UsuarioRepository usuarioRepository;
    private final CotizacionRepository cotizacionRepository;
    private final MovimientoInventarioRepository movimientoRepository;
    private final InventarioService inventarioService;
    private final FestividadService festividadService;

    public DashboardServiceImpl(PedidoRepository pedidoRepository,
                                DetallePedidoRepository detallePedidoRepository,
                                UsuarioRepository usuarioRepository,
                                CotizacionRepository cotizacionRepository,
                                MovimientoInventarioRepository movimientoRepository,
                                InventarioService inventarioService,
                                FestividadService festividadService) {
        this.pedidoRepository = pedidoRepository;
        this.detallePedidoRepository = detallePedidoRepository;
        this.usuarioRepository = usuarioRepository;
        this.cotizacionRepository = cotizacionRepository;
        this.movimientoRepository = movimientoRepository;
        this.inventarioService = inventarioService;
        this.festividadService = festividadService;
    }

    @Override
    @Transactional(readOnly = true)
    public DashboardOperativoDTO operativo() {
        LocalDate hoy = LocalDate.now(ZONA);

        Map<EstadoPedido, Long> porEstado = new EnumMap<>(EstadoPedido.class);
        for (EstadoPedido estado : EstadoPedido.values()) {
            porEstado.put(estado, 0L);
        }
        for (Object[] fila : pedidoRepository.contarPorEstadoEnRango(hoy.atStartOfDay(), hoy.plusDays(1).atStartOfDay())) {
            porEstado.put((EstadoPedido) fila[0], ((Number) fila[1]).longValue());
        }

        List<DashboardOperativoDTO.Recojo> recojosHoy = pedidoRepository
                .findByFechaRecojoAndEstadoInOrderByFranjaHorariaAsc(hoy, RECOJO_PENDIENTE).stream()
                .map(p -> new DashboardOperativoDTO.Recojo(p.getId(), p.getFranjaHoraria(), p.getNombreRecoge(), p.getEstado(), p.getTotal()))
                .toList();

        return new DashboardOperativoDTO(
                hoy,
                porEstado,
                pedidoRepository.countByEstado(EstadoPedido.PAGO_POR_VALIDAR),
                pedidoRepository.countByEstado(EstadoPedido.PAGADO),
                cotizacionRepository.countByEstado(EstadoCotizacion.PENDIENTE),
                recojosHoy,
                pedidoRepository.countByFechaRecojoAndEstadoIn(hoy.plusDays(1), RECOJO_PENDIENTE),
                inventarioService.resumen(),
                festividadService.proximas(3),
                pedidoRepository.findTop6ByOrderByFechaPedidoDesc().stream().map(this::reciente).toList());
    }

    @Override
    @Transactional(readOnly = true)
    public DashboardFinancieroDTO financiero() {
        LocalDate hoy = LocalDate.now(ZONA);
        LocalDate inicioAnioAnterior = hoy.withDayOfYear(1).minusYears(1);
        List<Venta> ventas = pedidoRepository
                .ventasEnRango(inicioAnioAnterior.atStartOfDay(), hoy.plusDays(1).atStartOfDay(), EstadoPedido.VENTA)
                .stream()
                .map(f -> new Venta(((LocalDateTime) f[0]).toLocalDate(), (BigDecimal) f[1]))
                .toList();

        LocalDate inicioSemana = hoy.with(DayOfWeek.MONDAY);
        LocalDate inicioMes = hoy.withDayOfMonth(1);
        LocalDate inicioAnio = hoy.withDayOfYear(1);

        Periodo periodoHoy = periodo(ventas, hoy, hoy, hoy.minusDays(1), hoy.minusDays(1));
        Periodo periodoSemana = periodo(ventas, inicioSemana, hoy, inicioSemana.minusWeeks(1), hoy.minusWeeks(1));
        Periodo periodoMes = periodo(ventas, inicioMes, hoy, inicioMes.minusMonths(1), hoy.minusMonths(1));
        Periodo periodoAnio = periodo(ventas, inicioAnio, hoy, inicioAnio.minusYears(1), hoy.minusYears(1));

        List<PuntoSerie> serie = new ArrayList<>();
        for (LocalDate dia = hoy.minusDays(29); !dia.isAfter(hoy); dia = dia.plusDays(1)) {
            LocalDate d = dia;
            List<Venta> delDia = ventas.stream().filter(v -> v.fecha().equals(d)).toList();
            serie.add(new PuntoSerie(d, sumar(delDia), delDia.size()));
        }

        List<VentaMes> porMes = new ArrayList<>();
        for (int mes = 1; mes <= hoy.getMonthValue(); mes++) {
            YearMonth ym = YearMonth.of(hoy.getYear(), mes);
            List<Venta> delMes = ventas.stream().filter(v -> YearMonth.from(v.fecha()).equals(ym)).toList();
            porMes.add(new VentaMes(ym.toString(), sumar(delMes), delMes.size()));
        }

        LocalDateTime desdeMes = inicioMes.atStartOfDay();
        LocalDateTime hastaManana = hoy.plusDays(1).atStartOfDay();
        List<ProductoVendido> masVendidos = detallePedidoRepository
                .productosMasVendidos(desdeMes, hastaManana, EstadoPedido.VENTA, PageRequest.of(0, 5)).stream()
                .map(f -> new ProductoVendido((UUID) f[0], (String) f[1], ((Number) f[2]).longValue(), (BigDecimal) f[3]))
                .toList();

        List<Object[]> categorias = detallePedidoRepository.ventasPorCategoria(desdeMes, hastaManana, EstadoPedido.VENTA);
        CategoriaVendida categoriaTop = null;
        if (!categorias.isEmpty()) {
            BigDecimal totalCategorias = categorias.stream()
                    .map(f -> (BigDecimal) f[2])
                    .reduce(BigDecimal.ZERO, BigDecimal::add);
            Object[] top = categorias.get(0);
            BigDecimal ingresos = (BigDecimal) top[2];
            double porcentaje = totalCategorias.signum() == 0 ? 0
                    : ingresos.multiply(BigDecimal.valueOf(100)).divide(totalCategorias, 1, RoundingMode.HALF_UP).doubleValue();
            categoriaTop = new CategoriaVendida((UUID) top[0], (String) top[1], ingresos, porcentaje);
        }

        return new DashboardFinancieroDTO("PEN", ZONA.getId(), periodoHoy, periodoSemana, periodoMes, periodoAnio,
                serie, porMes, masVendidos, categoriaTop,
                usuarioRepository.countByRolAndActivoTrue(RolUsuario.CLIENTE),
                usuarioRepository.countByRolAndFechaRegistroGreaterThanEqual(RolUsuario.CLIENTE, desdeMes),
                rentabilidad(periodoMes.ingresos(), desdeMes, hastaManana, inicioMes.minusMonths(1).atStartOfDay()));
    }

    private DashboardFinancieroDTO.Rentabilidad rentabilidad(BigDecimal ventas, LocalDateTime desde, LocalDateTime hasta,
                                                             LocalDateTime desdeMesAnterior) {
        BigDecimal compras = movimientoRepository.sumarCompras(desde, hasta);
        BigDecimal ganancia = ventas.subtract(compras);
        Double margen = ventas.signum() == 0 ? null
                : ganancia.multiply(BigDecimal.valueOf(100)).divide(ventas, 1, RoundingMode.HALF_UP).doubleValue();
        return new DashboardFinancieroDTO.Rentabilidad(ventas, compras, ganancia, margen,
                movimientoRepository.sumarCompras(desdeMesAnterior, desde));
    }

    private DashboardOperativoDTO.PedidoReciente reciente(Pedido p) {
        String cliente = p.getUsuario() == null ? p.getNombreRecoge()
                : (p.getUsuario().getNombre() + " " + (p.getUsuario().getApellidos() == null ? "" : p.getUsuario().getApellidos())).trim();
        return new DashboardOperativoDTO.PedidoReciente(p.getId(), p.getFechaPedido(), cliente, p.getEstado(), p.getTotal());
    }

    private Periodo periodo(List<Venta> ventas, LocalDate desde, LocalDate hasta,
                            LocalDate desdeAnterior, LocalDate hastaAnterior) {
        List<Venta> actual = filtrar(ventas, desde, hasta);
        BigDecimal ingresos = sumar(actual);
        BigDecimal anterior = sumar(filtrar(ventas, desdeAnterior, hastaAnterior));
        BigDecimal ticket = actual.isEmpty() ? BigDecimal.ZERO
                : ingresos.divide(BigDecimal.valueOf(actual.size()), 2, RoundingMode.HALF_UP);
        Double variacion = anterior.signum() == 0 ? null
                : ingresos.subtract(anterior).multiply(BigDecimal.valueOf(100))
                        .divide(anterior, 1, RoundingMode.HALF_UP).doubleValue();
        return new Periodo(ingresos, actual.size(), ticket, variacion);
    }

    private List<Venta> filtrar(List<Venta> ventas, LocalDate desde, LocalDate hasta) {
        return ventas.stream().filter(v -> !v.fecha().isBefore(desde) && !v.fecha().isAfter(hasta)).toList();
    }

    private BigDecimal sumar(List<Venta> ventas) {
        return ventas.stream().map(Venta::total).reduce(BigDecimal.ZERO, BigDecimal::add);
    }

    private record Venta(LocalDate fecha, BigDecimal total) {
    }
}
