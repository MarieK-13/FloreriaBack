package com.sistema.FloreriaBack.service.impl;

import com.sistema.FloreriaBack.dto.request.CheckoutClienteRequestDTO;
import com.sistema.FloreriaBack.dto.request.DetallePedidoRequestDTO;
import com.sistema.FloreriaBack.dto.request.PedidoRequestDTO;
import com.sistema.FloreriaBack.dto.request.ReportePagoRequestDTO;
import com.sistema.FloreriaBack.dto.response.PedidoHistorialResponseDTO;
import com.sistema.FloreriaBack.dto.response.PedidoResponseDTO;
import com.sistema.FloreriaBack.dto.response.ReporteVentasDTO;
import com.sistema.FloreriaBack.exception.BusinessRuleException;
import com.sistema.FloreriaBack.exception.ResourceNotFoundException;
import com.sistema.FloreriaBack.mapper.PedidoMapper;
import com.sistema.FloreriaBack.model.DetallePedido;
import com.sistema.FloreriaBack.model.Pedido;
import com.sistema.FloreriaBack.model.PedidoHistorial;
import com.sistema.FloreriaBack.model.Producto;
import com.sistema.FloreriaBack.model.Usuario;
import com.sistema.FloreriaBack.model.enums.EstadoPedido;
import com.sistema.FloreriaBack.model.enums.FranjaHoraria;
import com.sistema.FloreriaBack.model.enums.TipoMovimiento;
import com.sistema.FloreriaBack.repository.PedidoHistorialRepository;
import com.sistema.FloreriaBack.repository.PedidoRepository;
import com.sistema.FloreriaBack.repository.ProductoRepository;
import com.sistema.FloreriaBack.repository.UsuarioRepository;
import com.sistema.FloreriaBack.security.UsuarioActual;
import com.sistema.FloreriaBack.security.UsuarioPrincipal;
import com.sistema.FloreriaBack.service.CalculadoraPrecios;
import com.sistema.FloreriaBack.service.InventarioService;
import com.sistema.FloreriaBack.service.NotificacionService;
import com.sistema.FloreriaBack.service.PedidoService;
import com.sistema.FloreriaBack.service.PreciosVigentes;
import com.sistema.FloreriaBack.util.DatosPersonales;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.security.SecureRandom;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
public class PedidoServiceImpl implements PedidoService {

    static final String DIRECCION_TIENDA = "Recojo en tienda";
    private static final String ACTOR_SISTEMA = "Sistema";
    private static final int DIAS_MAXIMOS_ANTICIPACION = 30;
    private static final ZoneId ZONA_TIENDA = ZoneId.of("America/Lima");
    private static final String ALFABETO_CODIGO = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    private static final DateTimeFormatter HORA_Y_FECHA = DateTimeFormatter.ofPattern("HH:mm 'del' dd/MM");
    private static final DateTimeFormatter FECHA = DateTimeFormatter.ofPattern("dd/MM/yyyy");

    private final PedidoRepository pedidoRepository;
    private final UsuarioRepository usuarioRepository;
    private final ProductoRepository productoRepository;
    private final PedidoHistorialRepository historialRepository;
    private final NotificacionService notificacionService;
    private final InventarioService inventarioService;
    private final PedidoMapper mapper;
    private final CalculadoraPrecios calculadoraPrecios;
    private final long minutosParaPagar;
    private final long diasParaRecoger;
    private final SecureRandom random = new SecureRandom();

    public PedidoServiceImpl(PedidoRepository pedidoRepository,
                             UsuarioRepository usuarioRepository,
                             ProductoRepository productoRepository,
                             PedidoHistorialRepository historialRepository,
                             NotificacionService notificacionService,
                             InventarioService inventarioService,
                             PedidoMapper mapper,
                             CalculadoraPrecios calculadoraPrecios,
                             @Value("${app.pedidos.minutos-para-pagar:120}") long minutosParaPagar,
                             @Value("${app.pedidos.dias-para-recoger:1}") long diasParaRecoger) {
        this.pedidoRepository = pedidoRepository;
        this.usuarioRepository = usuarioRepository;
        this.productoRepository = productoRepository;
        this.historialRepository = historialRepository;
        this.notificacionService = notificacionService;
        this.inventarioService = inventarioService;
        this.mapper = mapper;
        this.calculadoraPrecios = calculadoraPrecios;
        this.minutosParaPagar = minutosParaPagar;
        this.diasParaRecoger = diasParaRecoger;
    }

    @Override
    @Transactional
    public PedidoResponseDTO crear(PedidoRequestDTO dto) {
        Usuario usuario = usuarioRepository.findById(dto.getUsuarioId())
                .orElseThrow(() -> new ResourceNotFoundException("Usuario no encontrado con ID: " + dto.getUsuarioId()));
        return procesarCreacion(usuario, dto);
    }

    @Override
    @Transactional
    public PedidoResponseDTO crearParaCliente(String emailUsuario, CheckoutClienteRequestDTO dto) {
        return procesarCreacion(buscarUsuarioPorEmail(emailUsuario), dto);
    }

    @Override
    @Transactional(readOnly = true)
    public List<PedidoResponseDTO> listarMisPedidos(String emailUsuario) {
        Usuario usuario = buscarUsuarioPorEmail(emailUsuario);
        return pedidoRepository.findByUsuarioId(usuario.getId()).stream()
                .sorted(Comparator.comparing(Pedido::getFechaPedido).reversed())
                .map(p -> mapper.toResponseDTO(p, true))
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public PedidoResponseDTO buscarPorId(UUID id) {
        Pedido pedido = pedidoRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Pedido no encontrado con ID: " + id));
        return mapper.toResponseDTO(pedido, esDelUsuarioActual(pedido.getUsuario().getId()));
    }

    @Override
    @Transactional(readOnly = true)
    public List<PedidoResponseDTO> listar() {
        return pedidoRepository.findAll().stream()
                .sorted(Comparator.comparing(Pedido::getFechaPedido).reversed())
                .map(p -> mapper.toResponseDTO(p, false))
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public List<PedidoResponseDTO> listarPorUsuario(UUID usuarioId) {
        if (!usuarioRepository.existsById(usuarioId)) {
            throw new ResourceNotFoundException("Usuario no encontrado con ID: " + usuarioId);
        }
        boolean esDueno = esDelUsuarioActual(usuarioId);
        return pedidoRepository.findByUsuarioId(usuarioId).stream()
                .map(p -> mapper.toResponseDTO(p, esDueno))
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public List<PedidoHistorialResponseDTO> historial(UUID id) {
        if (!pedidoRepository.existsById(id)) {
            throw new ResourceNotFoundException("Pedido no encontrado con ID: " + id);
        }
        return historialRepository.findByPedidoIdOrderByFechaAsc(id).stream()
                .map(mapper::toHistorialResponseDTO)
                .toList();
    }

    @Override
    @Transactional
    public PedidoResponseDTO reportarPago(UUID id, ReportePagoRequestDTO dto) {
        Pedido pedido = bloquearPedido(id);
        if (pedido.getEstado() != EstadoPedido.PENDIENTE_PAGO) {
            throw new BusinessRuleException("Este pedido no está esperando un pago");
        }
        if (pedido.getExpiraEn() != null && pedido.getExpiraEn().isBefore(LocalDateTime.now())) {
            throw new BusinessRuleException("El plazo para pagar venció; el pedido será cancelado");
        }
        pedido.setMetodoPago(dto.getMetodoPago());
        pedido.setNumeroOperacion(dto.getNumeroOperacion().trim().toUpperCase());
        aplicarCambio(pedido, EstadoPedido.PAGO_POR_VALIDAR, null);
        return mapper.toResponseDTO(pedido, true);
    }

    @Override
    @Transactional
    public PedidoResponseDTO cancelarPorCliente(UUID id) {
        Pedido pedido = bloquearPedido(id);
        if (pedido.getEstado() != EstadoPedido.PENDIENTE_PAGO) {
            throw new BusinessRuleException("Solo puede cancelar un pedido que aún no ha pagado");
        }
        aplicarCambio(pedido, EstadoPedido.CANCELADO, "Cancelado por el cliente");
        return mapper.toResponseDTO(pedido, true);
    }

    @Override
    @Transactional
    public PedidoResponseDTO cambiarEstado(UUID id, EstadoPedido nuevoEstado, String codigoRecojo, String motivo) {
        Pedido pedido = bloquearPedido(id);
        EstadoPedido actual = pedido.getEstado();

        if (!actual.puedePasarA(nuevoEstado)) {
            throw new BusinessRuleException("No se puede pasar de " + actual + " a " + nuevoEstado);
        }
        if (nuevoEstado == EstadoPedido.PAGO_POR_VALIDAR) {
            throw new BusinessRuleException("El número de operación lo informa el cliente");
        }
        if (nuevoEstado == EstadoPedido.ENTREGADO && !codigoValido(pedido, codigoRecojo)) {
            throw new BusinessRuleException("El código de recojo no es correcto");
        }

        aplicarCambio(pedido, nuevoEstado, DatosPersonales.textoOpcional(motivo));
        return mapper.toResponseDTO(pedido, false);
    }

    @Override
    @Transactional
    public void cancelarPorPagoVencido(UUID id) {
        Pedido pedido = bloquearPedido(id);
        boolean vencido = pedido.getEstado() == EstadoPedido.PENDIENTE_PAGO
                && pedido.getExpiraEn() != null
                && pedido.getExpiraEn().isBefore(LocalDateTime.now());
        if (vencido) {
            aplicarCambio(pedido, EstadoPedido.CANCELADO, "No se recibió el pago dentro del plazo");
        }
    }

    @Override
    @Transactional
    public void marcarNoRecogido(UUID id) {
        Pedido pedido = bloquearPedido(id);
        boolean vencido = pedido.getEstado() == EstadoPedido.LISTO_PARA_RECOJO
                && pedido.getLimiteRecojo() != null
                && pedido.getLimiteRecojo().isBefore(LocalDate.now());
        if (vencido) {
            aplicarCambio(pedido, EstadoPedido.NO_RECOGIDO, "Venció el plazo de recojo");
        }
    }

    @Override
    @Transactional(readOnly = true)
    public List<PedidoResponseDTO> listarPorRangoDeFechas(LocalDate inicio, LocalDate fin) {
        validarRango(inicio, fin);
        return pedidoRepository.buscarPorRangoDeFechas(inicio.atStartOfDay(), fin.plusDays(1).atStartOfDay()).stream()
                .map(p -> mapper.toResponseDTO(p, false))
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public ReporteVentasDTO reporteDeVentas(LocalDate inicio, LocalDate fin) {
        validarRango(inicio, fin);
        LocalDateTime desde = inicio.atStartOfDay();
        LocalDateTime hasta = fin.plusDays(1).atStartOfDay();
        BigDecimal total = pedidoRepository.sumarVentasPagadasEnRango(desde, hasta, EstadoPedido.VENTA);
        long cantidad = pedidoRepository.contarPedidosPagadosEnRango(desde, hasta, EstadoPedido.VENTA);
        return new ReporteVentasDTO(inicio, fin, cantidad, total != null ? total : BigDecimal.ZERO);
    }

    private PedidoResponseDTO procesarCreacion(Usuario usuario, CheckoutClienteRequestDTO dto) {
        validarFechaRecojo(dto.getFechaRecojo(), dto.getFranjaHoraria());

        Pedido pedido = Pedido.builder()
                .fechaPedido(LocalDateTime.now())
                .usuario(usuario)
                .direccionEntrega(DIRECCION_TIENDA)
                .instruccionesEntrega(DatosPersonales.textoOpcional(dto.getInstruccionesEntrega()))
                .fechaRecojo(dto.getFechaRecojo())
                .franjaHoraria(dto.getFranjaHoraria())
                .nombreRecoge(DatosPersonales.textoOpcional(dto.getNombreRecoge()))
                .telefonoRecoge(normalizarTelefonoOpcional(dto.getTelefonoRecoge()))
                .mensajeTarjeta(DatosPersonales.textoOpcional(dto.getMensajeTarjeta()))
                .estado(EstadoPedido.PENDIENTE_PAGO)
                .expiraEn(LocalDateTime.now().plusMinutes(minutosParaPagar))
                .total(BigDecimal.ZERO)
                .build();

        // TreeMap: une productos repetidos y bloquea las filas siempre en el mismo orden (evita deadlocks)
        Map<UUID, Integer> cantidadesPorProducto = dto.getDetalles().stream()
                .collect(Collectors.toMap(DetallePedidoRequestDTO::getProductoId,
                        DetallePedidoRequestDTO::getCantidad, Integer::sum, TreeMap::new));

        BigDecimal total = BigDecimal.ZERO;
        List<SalidaStock> salidas = new ArrayList<>();
        PreciosVigentes precios = calculadoraPrecios.vigentes();
        for (Map.Entry<UUID, Integer> item : cantidadesPorProducto.entrySet()) {
            UUID productoId = item.getKey();
            int cantidad = item.getValue();
            Producto producto = productoRepository.buscarPorIdParaActualizar(productoId)
                    .orElseThrow(() -> new ResourceNotFoundException("Producto no encontrado: " + productoId));

            if (!Boolean.TRUE.equals(producto.getDisponible()) || producto.getStock() < cantidad) {
                throw new BusinessRuleException(
                        "Stock insuficiente para \"" + producto.getNombre() + "\". Disponible: " + producto.getStock());
            }

            salidas.add(new SalidaStock(producto, cantidad, producto.getStock()));
            producto.setStock(producto.getStock() - cantidad);
            if (producto.getStock() == 0) {
                producto.setDisponible(false);
            }
            productoRepository.save(producto);

            BigDecimal precioUnitario = precios.precioFinal(producto);
            BigDecimal subtotal = precioUnitario.multiply(BigDecimal.valueOf(cantidad));
            pedido.addDetalle(DetallePedido.builder()
                    .producto(producto)
                    .productoNombre(producto.getNombre())
                    .cantidad(cantidad)
                    .precioUnitario(precioUnitario)
                    .subtotal(subtotal)
                    .build());
            total = total.add(subtotal);
        }

        pedido.setTotal(total);
        Pedido guardado = pedidoRepository.save(pedido);
        salidas.forEach(s -> inventarioService.registrarMovimiento(
                s.producto(), TipoMovimiento.SALIDA_VENTA, -s.cantidad(), s.stockAntes(), guardado.getId(), null));
        registrarHistorial(guardado, null, EstadoPedido.PENDIENTE_PAGO, null);
        notificacionService.notificar(usuario.getId(), "Pedido registrado",
                "Paga S/ " + total + " por Yape o Plin e informa el número de operación antes de las "
                        + guardado.getExpiraEn().format(HORA_Y_FECHA) + ". Si no, el pedido se cancela.",
                guardado.getId());
        return mapper.toResponseDTO(guardado, true);
    }

    private void aplicarCambio(Pedido pedido, EstadoPedido nuevoEstado, String motivo) {
        EstadoPedido anterior = pedido.getEstado();

        switch (nuevoEstado) {
            case CANCELADO -> {
                if (anterior.reponeStockAlCancelar()) {
                    reponerStock(pedido);
                }
                pedido.setMotivoCancelacion(motivo != null ? motivo : "Cancelado por la florería");
            }
            case NO_RECOGIDO -> pedido.setMotivoCancelacion(motivo);
            case PENDIENTE_PAGO -> pedido.setExpiraEn(LocalDateTime.now().plusMinutes(minutosParaPagar));
            case PAGADO -> pedido.setFechaPagoConfirmado(LocalDateTime.now());
            case LISTO_PARA_RECOJO -> {
                pedido.setCodigoRecojo(generarCodigo());
                LocalDate base = pedido.getFechaRecojo() != null && pedido.getFechaRecojo().isAfter(LocalDate.now())
                        ? pedido.getFechaRecojo()
                        : LocalDate.now();
                pedido.setLimiteRecojo(base.plusDays(diasParaRecoger));
            }
            default -> {
            }
        }

        pedido.setEstado(nuevoEstado);
        pedidoRepository.save(pedido);
        registrarHistorial(pedido, anterior, nuevoEstado, motivo);
        notificarCliente(pedido, nuevoEstado, motivo);
    }

    private void reponerStock(Pedido pedido) {
        List<DetallePedido> detallesOrdenados = pedido.getDetalles().stream()
                .sorted(Comparator.comparing(d -> d.getProducto().getId()))
                .toList();
        for (DetallePedido detalle : detallesOrdenados) {
            Producto producto = productoRepository.buscarPorIdParaActualizar(detalle.getProducto().getId())
                    .orElseThrow(() -> new ResourceNotFoundException("Producto no encontrado"));
            int antes = producto.getStock();
            producto.setStock(antes + detalle.getCantidad());
            producto.setDisponible(true);
            productoRepository.save(producto);
            inventarioService.registrarMovimiento(producto, TipoMovimiento.ENTRADA_CANCELACION,
                    detalle.getCantidad(), antes, pedido.getId(), null);
        }
    }

    private void registrarHistorial(Pedido pedido, EstadoPedido anterior, EstadoPedido nuevo, String motivo) {
        UsuarioPrincipal actor = UsuarioActual.obtener().orElse(null);
        historialRepository.save(PedidoHistorial.builder()
                .pedidoId(pedido.getId())
                .estadoAnterior(anterior)
                .estadoNuevo(nuevo)
                .usuarioId(actor != null ? actor.getId() : null)
                .usuarioNombre(actor != null ? actor.getNombre() : ACTOR_SISTEMA)
                .motivo(motivo)
                .fecha(LocalDateTime.now())
                .build());
    }

    private void notificarCliente(Pedido pedido, EstadoPedido estado, String motivo) {
        String[] aviso = switch (estado) {
            case PENDIENTE_PAGO -> new String[]{"Pago no validado",
                    "No pudimos validar tu pago" + (motivo != null ? " (" + motivo + ")" : "")
                            + ". Vuelve a informarlo antes de las " + pedido.getExpiraEn().format(HORA_Y_FECHA) + "."};
            case PAGADO -> new String[]{"Pago confirmado", "Recibimos tu pago. Pronto empezaremos a preparar tu pedido."};
            case EN_PREPARACION -> new String[]{"Pedido en preparación", "Nuestro taller floral está armando tu pedido."};
            case LISTO_PARA_RECOJO -> new String[]{"¡Tu pedido está listo!",
                    "Recógelo en tienda hasta el " + pedido.getLimiteRecojo().format(FECHA)
                            + " presentando el código " + pedido.getCodigoRecojo() + "."};
            case ENTREGADO -> new String[]{"Pedido entregado", "Gracias por comprar en FloriaSmart."};
            case CANCELADO -> new String[]{"Pedido cancelado", pedido.getMotivoCancelacion() + "."};
            case NO_RECOGIDO -> new String[]{"Pedido no recogido",
                    "Venció el plazo de recojo. Según los términos de compra, el pedido no es reembolsable."};
            default -> null;
        };
        if (aviso != null) {
            notificacionService.notificar(pedido.getUsuario().getId(), aviso[0], aviso[1], pedido.getId());
        }
    }

    private Pedido bloquearPedido(UUID id) {
        return pedidoRepository.buscarPorIdParaActualizar(id)
                .orElseThrow(() -> new ResourceNotFoundException("Pedido no encontrado"));
    }

    private Usuario buscarUsuarioPorEmail(String email) {
        return usuarioRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new ResourceNotFoundException("Usuario no encontrado con email: " + email));
    }

    private boolean esDelUsuarioActual(UUID usuarioId) {
        return UsuarioActual.obtener().map(u -> u.getId().equals(usuarioId)).orElse(false);
    }

    private boolean codigoValido(Pedido pedido, String codigo) {
        return codigo != null && pedido.getCodigoRecojo() != null
                && pedido.getCodigoRecojo().equalsIgnoreCase(codigo.trim());
    }

    private String generarCodigo() {
        StringBuilder codigo = new StringBuilder(6);
        for (int i = 0; i < 6; i++) {
            codigo.append(ALFABETO_CODIGO.charAt(random.nextInt(ALFABETO_CODIGO.length())));
        }
        return codigo.toString();
    }

    private void validarFechaRecojo(LocalDate fecha, FranjaHoraria franja) {
        if (fecha == null) {
            throw new BusinessRuleException("La fecha de recojo es obligatoria");
        }
        LocalDate hoy = LocalDate.now(ZONA_TIENDA);
        if (fecha.isBefore(hoy)) {
            throw new BusinessRuleException("La fecha de recojo no puede ser pasada");
        }
        if (fecha.getDayOfWeek() == DayOfWeek.SUNDAY) {
            throw new BusinessRuleException("La tienda no atiende los domingos; elige otra fecha");
        }
        if (fecha.equals(hoy) && franja != null && !LocalTime.now(ZONA_TIENDA).isBefore(franja.getFin())) {
            throw new BusinessRuleException("Ese horario de hoy ya pasó; elige otro");
        }
        if (fecha.isAfter(hoy.plusDays(DIAS_MAXIMOS_ANTICIPACION))) {
            throw new BusinessRuleException("Solo se aceptan pedidos con hasta " + DIAS_MAXIMOS_ANTICIPACION + " días de anticipación");
        }
    }

    private String normalizarTelefonoOpcional(String telefono) {
        String limpio = DatosPersonales.textoOpcional(telefono);
        return limpio == null ? null : DatosPersonales.normalizarTelefono(limpio);
    }

    private void validarRango(LocalDate inicio, LocalDate fin) {
        if (inicio == null || fin == null) {
            throw new BusinessRuleException("Debe indicar la fecha de inicio y la fecha de fin");
        }
        if (inicio.isAfter(fin)) {
            throw new BusinessRuleException("La fecha de inicio no puede ser posterior a la fecha de fin");
        }
    }

    private record SalidaStock(Producto producto, int cantidad, int stockAntes) {
    }
}
