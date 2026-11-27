package com.sistema.FloreriaBack.service.impl;

import com.sistema.FloreriaBack.dto.request.CheckoutClienteRequestDTO;
import com.sistema.FloreriaBack.dto.request.DetallePedidoRequestDTO;
import com.sistema.FloreriaBack.dto.request.PedidoRequestDTO;
import com.sistema.FloreriaBack.dto.response.PedidoResponseDTO;
import com.sistema.FloreriaBack.dto.response.ReporteVentasDTO;
import com.sistema.FloreriaBack.exception.BusinessRuleException;
import com.sistema.FloreriaBack.exception.ResourceNotFoundException;
import com.sistema.FloreriaBack.mapper.PedidoMapper;
import com.sistema.FloreriaBack.model.DetallePedido;
import com.sistema.FloreriaBack.model.Pedido;
import com.sistema.FloreriaBack.model.Producto;
import com.sistema.FloreriaBack.model.Usuario;
import com.sistema.FloreriaBack.model.enums.EstadoPedido;
import com.sistema.FloreriaBack.repository.PedidoRepository;
import com.sistema.FloreriaBack.repository.ProductoRepository;
import com.sistema.FloreriaBack.repository.UsuarioRepository;
import com.sistema.FloreriaBack.service.PedidoService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Comparator;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
public class PedidoServiceImpl implements PedidoService {

    private static final Set<EstadoPedido> ESTADOS_PAGADOS = Set.of(
            EstadoPedido.PAGADO,
            EstadoPedido.ENTREGADO);

    private final PedidoRepository pedidoRepository;
    private final UsuarioRepository usuarioRepository;
    private final ProductoRepository productoRepository;
    private final PedidoMapper mapper;

    public PedidoServiceImpl(PedidoRepository pedidoRepository,
            UsuarioRepository usuarioRepository,
            ProductoRepository productoRepository,
            PedidoMapper mapper) {
        this.pedidoRepository = pedidoRepository;
        this.usuarioRepository = usuarioRepository;
        this.productoRepository = productoRepository;
        this.mapper = mapper;
    }

    @Override
    @Transactional
    public PedidoResponseDTO crear(PedidoRequestDTO dto) {
        Usuario usuario = usuarioRepository.findById(dto.getUsuarioId())
                .orElseThrow(
                        () -> new ResourceNotFoundException("Usuario no encontrado con ID: " + dto.getUsuarioId()));
        return procesarCreacionPedido(usuario, dto.getDireccionEntrega(), dto.getInstruccionesEntrega(), dto.getDetalles());
    }

    @Override
    @Transactional
    public PedidoResponseDTO crearParaCliente(String emailUsuario, CheckoutClienteRequestDTO dto) {
        Usuario usuario = usuarioRepository.findByEmailIgnoreCase(emailUsuario)
                .orElseThrow(
                        () -> new ResourceNotFoundException("Usuario no encontrado con email: " + emailUsuario));
        return procesarCreacionPedido(usuario, dto.getDireccionEntrega(), dto.getInstruccionesEntrega(), dto.getDetalles());
    }

    @Override
    @Transactional(readOnly = true)
    public List<PedidoResponseDTO> listarMisPedidos(String emailUsuario) {
        Usuario usuario = usuarioRepository.findByEmailIgnoreCase(emailUsuario)
                .orElseThrow(
                        () -> new ResourceNotFoundException("Usuario no encontrado con email: " + emailUsuario));
        return pedidoRepository.findByUsuarioId(usuario.getId()).stream()
                .map(mapper::toResponseDTO)
                .collect(Collectors.toList());
    }

    private PedidoResponseDTO procesarCreacionPedido(
            Usuario usuario,
            String direccionEntrega,
            String instruccionesEntrega,
            List<DetallePedidoRequestDTO> detalles) {

        Pedido pedido = Pedido.builder()
                .fechaPedido(LocalDateTime.now())
                .usuario(usuario)
                .direccionEntrega(direccionEntrega)
                .instruccionesEntrega(instruccionesEntrega)
                .estado(EstadoPedido.PENDIENTE)
                .total(BigDecimal.ZERO)
                .build();

        BigDecimal totalAcumulado = BigDecimal.ZERO;

        List<DetallePedidoRequestDTO> detallesOrdenados = detalles.stream()
                .sorted(Comparator.comparing(DetallePedidoRequestDTO::getProductoId))
                .collect(Collectors.toList());

        for (DetallePedidoRequestDTO itemDto : detallesOrdenados) {
            Producto producto = productoRepository.buscarPorIdParaActualizar(itemDto.getProductoId())
                    .orElseThrow(
                            () -> new ResourceNotFoundException("Producto no encontrado: " + itemDto.getProductoId()));

            if (!Boolean.TRUE.equals(producto.getDisponible()) || producto.getStock() < itemDto.getCantidad()) {
                throw new BusinessRuleException(
                        "Stock insuficiente para \"" + producto.getNombre() + "\". Disponible: " + producto.getStock());
            }

            producto.setStock(producto.getStock() - itemDto.getCantidad());
            if (producto.getStock() == 0) {
                producto.setDisponible(false);
            }
            productoRepository.save(producto);

            BigDecimal subtotal = producto.getPrecio().multiply(BigDecimal.valueOf(itemDto.getCantidad()));

            DetallePedido detalle = DetallePedido.builder()
                    .producto(producto)
                    .productoNombre(producto.getNombre())
                    .cantidad(itemDto.getCantidad())
                    .precioUnitario(producto.getPrecio())
                    .subtotal(subtotal)
                    .build();

            pedido.addDetalle(detalle);
            totalAcumulado = totalAcumulado.add(subtotal);
        }

        pedido.setTotal(totalAcumulado);
        Pedido guardado = pedidoRepository.save(pedido);
        return mapper.toResponseDTO(guardado);
    }

    @Override
    @Transactional(readOnly = true)
    public PedidoResponseDTO buscarPorId(UUID id) {
        Pedido pedido = pedidoRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Pedido no encontrado con ID: " + id));
        return mapper.toResponseDTO(pedido);
    }

    @Override
    @Transactional(readOnly = true)
    public List<PedidoResponseDTO> listar() {
        return pedidoRepository.findAll().stream()
                .map(mapper::toResponseDTO)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public List<PedidoResponseDTO> listarPorUsuario(UUID usuarioId) {
        if (!usuarioRepository.existsById(usuarioId)) {
            throw new ResourceNotFoundException("Usuario no encontrado con ID: " + usuarioId);
        }
        return pedidoRepository.findByUsuarioId(usuarioId).stream()
                .map(mapper::toResponseDTO)
                .collect(Collectors.toList());
    }

    @Transactional
    @Override
    public PedidoResponseDTO cambiarEstado(UUID id, EstadoPedido nuevoEstado) {
        Pedido pedido = pedidoRepository.buscarPorIdParaActualizar(id)
                .orElseThrow(() -> new ResourceNotFoundException("Pedido no encontrado"));

        if (!pedido.getEstado().puedePasarA(nuevoEstado)) {
            throw new BusinessRuleException("No se puede pasar de " + pedido.getEstado() + " a " + nuevoEstado);
        }

        if (nuevoEstado == EstadoPedido.CANCELADO) {
            List<DetallePedido> detallesOrdenados = pedido.getDetalles().stream()
                    .sorted(Comparator.comparing(d -> d.getProducto().getId()))
                    .collect(Collectors.toList());

            for (DetallePedido detalle : detallesOrdenados) {
                Producto producto = productoRepository.buscarPorIdParaActualizar(detalle.getProducto().getId())
                        .orElseThrow(() -> new ResourceNotFoundException("Producto no encontrado"));
                producto.setStock(producto.getStock() + detalle.getCantidad());
                producto.setDisponible(true);
                productoRepository.save(producto);
            }
        }

        pedido.setEstado(nuevoEstado);
        Pedido pedidoGuardado = pedidoRepository.save(pedido);

        return mapper.toResponseDTO(pedidoGuardado);
    }

    @Override
    @Transactional(readOnly = true)
    public List<PedidoResponseDTO> listarPorRangoDeFechas(LocalDate inicio, LocalDate fin) {
        validarRango(inicio, fin);
        return pedidoRepository.buscarPorRangoDeFechas(inicioDelDia(inicio), finDelDia(fin)).stream()
                .map(mapper::toResponseDTO)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public ReporteVentasDTO reporteDeVentas(LocalDate inicio, LocalDate fin) {
        validarRango(inicio, fin);
        LocalDateTime desde = inicioDelDia(inicio);
        LocalDateTime hasta = finDelDia(fin);

        BigDecimal total = pedidoRepository.sumarVentasPagadasEnRango(desde, hasta, ESTADOS_PAGADOS);
        long cantidad = pedidoRepository.contarPedidosPagadosEnRango(desde, hasta, ESTADOS_PAGADOS);

        return new ReporteVentasDTO(inicio, fin, cantidad, total != null ? total : BigDecimal.ZERO);
    }

    private void validarRango(LocalDate inicio, LocalDate fin) {
        if (inicio == null || fin == null) {
            throw new BusinessRuleException("Debe indicar la fecha de inicio y la fecha de fin");
        }
        if (inicio.isAfter(fin)) {
            throw new BusinessRuleException("La fecha de inicio no puede ser posterior a la fecha de fin");
        }
    }

    private LocalDateTime inicioDelDia(LocalDate fecha) {
        return fecha.atStartOfDay();
    }

    private LocalDateTime finDelDia(LocalDate fecha) {
        return fecha.plusDays(1).atStartOfDay();
    }
}
