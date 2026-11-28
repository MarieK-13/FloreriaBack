package com.sistema.FloreriaBack.service.impl;

import com.sistema.FloreriaBack.dto.request.AjusteInventarioRequestDTO;
import com.sistema.FloreriaBack.dto.request.EntradaInventarioRequestDTO;
import com.sistema.FloreriaBack.dto.response.InventarioItemDTO;
import com.sistema.FloreriaBack.dto.response.InventarioResumenDTO;
import com.sistema.FloreriaBack.dto.response.MovimientoInventarioDTO;
import com.sistema.FloreriaBack.exception.BusinessRuleException;
import com.sistema.FloreriaBack.exception.ResourceNotFoundException;
import com.sistema.FloreriaBack.model.MovimientoInventario;
import com.sistema.FloreriaBack.model.Producto;
import com.sistema.FloreriaBack.model.enums.TipoMovimiento;
import com.sistema.FloreriaBack.repository.MovimientoInventarioRepository;
import com.sistema.FloreriaBack.repository.ProductoRepository;
import com.sistema.FloreriaBack.security.UsuarioActual;
import com.sistema.FloreriaBack.security.UsuarioPrincipal;
import com.sistema.FloreriaBack.service.InventarioService;
import com.sistema.FloreriaBack.util.DatosPersonales;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.UUID;

@Service
public class InventarioServiceImpl implements InventarioService {

    static final String AGOTADO = "AGOTADO";
    static final String BAJO = "BAJO";
    static final String OK = "OK";
    private static final int STOCK_MINIMO_POR_DEFECTO = 5;
    private static final int CRITICOS = 5;

    private final ProductoRepository productoRepository;
    private final MovimientoInventarioRepository movimientoRepository;

    public InventarioServiceImpl(ProductoRepository productoRepository,
                                 MovimientoInventarioRepository movimientoRepository) {
        this.productoRepository = productoRepository;
        this.movimientoRepository = movimientoRepository;
    }

    @Override
    @Transactional(readOnly = true)
    public InventarioResumenDTO resumen() {
        List<InventarioItemDTO> items = todosOrdenadosPorCriticidad();
        long agotados = items.stream().filter(i -> AGOTADO.equals(i.estado())).count();
        long bajos = items.stream().filter(i -> BAJO.equals(i.estado())).count();
        List<InventarioItemDTO> criticos = items.stream().filter(i -> !OK.equals(i.estado())).limit(CRITICOS).toList();
        return new InventarioResumenDTO(items.size(), items.size() - agotados, bajos, agotados, criticos);
    }

    @Override
    @Transactional(readOnly = true)
    public List<InventarioItemDTO> listar(String estado) {
        String filtro = estado == null || estado.isBlank() ? null : estado.trim().toUpperCase(Locale.ROOT);
        if (filtro != null && !List.of(AGOTADO, BAJO, OK).contains(filtro)) {
            throw new BusinessRuleException("Estado de inventario no válido: " + estado);
        }
        return todosOrdenadosPorCriticidad().stream()
                .filter(i -> filtro == null || filtro.equals(i.estado()))
                .toList();
    }

    @Override
    @Transactional
    public MovimientoInventarioDTO registrarEntrada(EntradaInventarioRequestDTO dto) {
        Producto producto = bloquear(dto.getProductoId());
        int antes = producto.getStock();
        producto.setStock(antes + dto.getCantidad());
        producto.setDisponible(true);
        productoRepository.save(producto);

        MovimientoInventario movimiento = construir(producto, TipoMovimiento.ENTRADA, dto.getCantidad(), antes, null,
                DatosPersonales.textoOpcional(dto.getNota()));
        movimiento.setProveedor(DatosPersonales.textoOpcional(dto.getProveedor()));
        asignarCostos(movimiento, dto);
        return toDTO(movimientoRepository.save(movimiento));
    }

    @Override
    @Transactional
    public MovimientoInventarioDTO registrarAjuste(AjusteInventarioRequestDTO dto) {
        Producto producto = bloquear(dto.getProductoId());
        int antes = producto.getStock();
        int diferencia = dto.getNuevoStock() - antes;
        if (diferencia == 0) {
            throw new BusinessRuleException("El stock indicado es igual al actual");
        }
        producto.setStock(dto.getNuevoStock());
        producto.setDisponible(dto.getNuevoStock() > 0);
        productoRepository.save(producto);

        TipoMovimiento tipo = dto.getMotivo() == AjusteInventarioRequestDTO.Motivo.CONTEO
                ? TipoMovimiento.AJUSTE
                : TipoMovimiento.MERMA;
        String nota = dto.getMotivo() + ": " + dto.getNota().trim();
        return toDTO(movimientoRepository.save(construir(producto, tipo, diferencia, antes, null, nota)));
    }

    @Override
    @Transactional(readOnly = true)
    public List<MovimientoInventarioDTO> movimientos(UUID productoId) {
        List<MovimientoInventario> lista = productoId == null
                ? movimientoRepository.findTop100ByOrderByFechaDesc()
                : movimientoRepository.findTop100ByProductoIdOrderByFechaDesc(productoId);
        return lista.stream().map(this::toDTO).toList();
    }

    @Override
    public void registrarMovimiento(Producto producto, TipoMovimiento tipo, int cantidad, int stockAntes,
                                    UUID pedidoId, String nota) {
        movimientoRepository.save(construir(producto, tipo, cantidad, stockAntes, pedidoId, nota));
    }

    private List<InventarioItemDTO> todosOrdenadosPorCriticidad() {
        return productoRepository.findAllConCategoria().stream()
                .map(this::toItem)
                .sorted(Comparator.comparingInt((InventarioItemDTO i) -> prioridad(i.estado()))
                        .thenComparingInt(InventarioItemDTO::stock)
                        .thenComparing(InventarioItemDTO::nombre))
                .toList();
    }

    private InventarioItemDTO toItem(Producto p) {
        int minimo = p.getStockMinimo() != null ? p.getStockMinimo() : STOCK_MINIMO_POR_DEFECTO;
        String estado = p.getStock() <= 0 ? AGOTADO : p.getStock() <= minimo ? BAJO : OK;
        return new InventarioItemDTO(p.getId(), p.getNombre(),
                p.getCategoria() != null ? p.getCategoria().getNombre() : null,
                p.getImagenUrl(), p.getStock(), minimo, estado);
    }

    private int prioridad(String estado) {
        return switch (estado) {
            case AGOTADO -> 0;
            case BAJO -> 1;
            default -> 2;
        };
    }

    private Producto bloquear(UUID productoId) {
        return productoRepository.buscarPorIdParaActualizar(productoId)
                .orElseThrow(() -> new ResourceNotFoundException("Producto no encontrado: " + productoId));
    }

    private MovimientoInventario construir(Producto producto, TipoMovimiento tipo, int cantidad, int stockAntes,
                                           UUID pedidoId, String nota) {
        UsuarioPrincipal actor = UsuarioActual.obtener().orElse(null);
        return MovimientoInventario.builder()
                .productoId(producto.getId())
                .productoNombre(producto.getNombre())
                .tipo(tipo)
                .cantidad(cantidad)
                .stockAntes(stockAntes)
                .stockDespues(producto.getStock())
                .pedidoId(pedidoId)
                .nota(nota)
                .usuarioId(actor != null ? actor.getId() : null)
                .usuarioNombre(actor != null ? actor.getNombre() : "Sistema")
                .fecha(LocalDateTime.now())
                .build();
    }

    private void asignarCostos(MovimientoInventario movimiento, EntradaInventarioRequestDTO dto) {
        BigDecimal cantidad = BigDecimal.valueOf(dto.getCantidad());
        if (dto.getCostoTotal() != null) {
            movimiento.setCostoTotal(dto.getCostoTotal().setScale(2, RoundingMode.HALF_UP));
            movimiento.setCostoUnitario(dto.getCostoTotal().divide(cantidad, 2, RoundingMode.HALF_UP));
        } else if (dto.getCostoUnitario() != null) {
            movimiento.setCostoUnitario(dto.getCostoUnitario().setScale(2, RoundingMode.HALF_UP));
            movimiento.setCostoTotal(dto.getCostoUnitario().multiply(cantidad).setScale(2, RoundingMode.HALF_UP));
        }
    }

    private MovimientoInventarioDTO toDTO(MovimientoInventario m) {
        return new MovimientoInventarioDTO(m.getId(), m.getProductoId(), m.getProductoNombre(), m.getTipo(),
                m.getCantidad(), m.getStockAntes(), m.getStockDespues(), m.getProveedor(), m.getCostoUnitario(),
                m.getCostoTotal(), m.getNota(), m.getPedidoId(), m.getUsuarioNombre(), m.getFecha());
    }
}
