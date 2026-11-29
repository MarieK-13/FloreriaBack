package com.sistema.FloreriaBack.service.impl;

import com.sistema.FloreriaBack.dto.request.CotizacionRequestDTO;
import com.sistema.FloreriaBack.dto.request.ItemCotizacionRequestDTO;
import com.sistema.FloreriaBack.dto.response.CotizacionResponseDTO;
import com.sistema.FloreriaBack.exception.BusinessRuleException;
import com.sistema.FloreriaBack.exception.ResourceNotFoundException;
import com.sistema.FloreriaBack.mapper.CotizacionMapper;
import com.sistema.FloreriaBack.model.Cotizacion;
import com.sistema.FloreriaBack.model.ItemCotizacion;
import com.sistema.FloreriaBack.model.Producto;
import com.sistema.FloreriaBack.model.Usuario;
import com.sistema.FloreriaBack.model.enums.EstadoCotizacion;
import com.sistema.FloreriaBack.repository.CotizacionRepository;
import com.sistema.FloreriaBack.repository.ProductoRepository;
import com.sistema.FloreriaBack.repository.UsuarioRepository;
import com.sistema.FloreriaBack.service.CalculadoraPrecios;
import com.sistema.FloreriaBack.service.CotizacionService;
import com.sistema.FloreriaBack.service.PreciosVigentes;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
public class CotizacionServiceImpl implements CotizacionService {
    private final CotizacionRepository cotizacionRepository;
    private final UsuarioRepository usuarioRepository;
    private final ProductoRepository productoRepository;
    private final CotizacionMapper cotizacionMapper;
    private final CalculadoraPrecios calculadoraPrecios;

    public CotizacionServiceImpl(CotizacionRepository cotizacionRepository,
            UsuarioRepository usuarioRepository,
            ProductoRepository productoRepository,
            CotizacionMapper cotizacionMapper,
            CalculadoraPrecios calculadoraPrecios) {
        this.cotizacionRepository = cotizacionRepository;
        this.usuarioRepository = usuarioRepository;
        this.productoRepository = productoRepository;
        this.cotizacionMapper = cotizacionMapper;
        this.calculadoraPrecios = calculadoraPrecios;
    }

    @Override
    @Transactional
    public CotizacionResponseDTO crearCotizacion(CotizacionRequestDTO dto) {
        Usuario usuario = usuarioRepository.findById(dto.getUsuarioId())
                .orElseThrow(
                        () -> new ResourceNotFoundException("Usuario no encontrado con ID: " + dto.getUsuarioId()));

        Cotizacion cotizacion = Cotizacion.builder()
                .fechaCreacion(LocalDateTime.now())
                .usuario(usuario)
                .mensajeCliente(dto.getMensajeCliente())
                .presupuesto(dto.getPresupuesto())
                .estado(EstadoCotizacion.PENDIENTE)
                .total(BigDecimal.ZERO)
                .build();

        BigDecimal totalAcumulado = BigDecimal.ZERO;
        PreciosVigentes precios = calculadoraPrecios.vigentes();
        Map<UUID, Integer> cantidadesPorProducto = dto.getItems().stream()
                .collect(Collectors.toMap(ItemCotizacionRequestDTO::getProductoId,
                        ItemCotizacionRequestDTO::getCantidad, Integer::sum, LinkedHashMap::new));

        for (Map.Entry<UUID, Integer> itemDto : cantidadesPorProducto.entrySet()) {
            UUID productoId = itemDto.getKey();
            int cantidad = itemDto.getValue();
            Producto producto = productoRepository.findById(productoId)
                    .orElseThrow(() -> new ResourceNotFoundException("Producto no encontrado: " + productoId));

            if (!Boolean.TRUE.equals(producto.getDisponible()) || producto.getStock() < cantidad) {
                throw new BusinessRuleException(
                        "Stock insuficiente para \"" + producto.getNombre() + "\". Disponible: " + producto.getStock());
            }

            BigDecimal precioUnitario = precios.precioFinal(producto);
            BigDecimal subtotal = precioUnitario.multiply(BigDecimal.valueOf(cantidad));

            ItemCotizacion item = ItemCotizacion.builder()
                    .producto(producto)
                    .productoNombre(producto.getNombre())
                    .cantidad(cantidad)
                    .precioUnitario(precioUnitario)
                    .subtotal(subtotal)
                    .build();

            cotizacion.addItem(item);
            totalAcumulado = totalAcumulado.add(subtotal);
        }

        if (dto.getPresupuesto() != null && totalAcumulado.compareTo(dto.getPresupuesto()) > 0) {
            throw new BusinessRuleException(
                    "El total de la cotización (S/ " + totalAcumulado + ") supera el presupuesto indicado (S/ "
                            + dto.getPresupuesto() + ")");
        }

        cotizacion.setTotal(totalAcumulado);
        Cotizacion guardada = cotizacionRepository.save(cotizacion);
        return cotizacionMapper.toResponseDTO(guardada);
    }

    @Override
    @Transactional(readOnly = true)
    public CotizacionResponseDTO buscarPorId(UUID id) {
        Cotizacion cotizacion = cotizacionRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Cotización no encontrada con ID: " + id));
        return cotizacionMapper.toResponseDTO(cotizacion);
    }

    @Override
    @Transactional(readOnly = true)
    public List<CotizacionResponseDTO> listarTodas() {
        return cotizacionRepository.findAll().stream()
                .map(cotizacionMapper::toResponseDTO)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public List<CotizacionResponseDTO> listarPorUsuario(UUID usuarioId) {
        if (!usuarioRepository.existsById(usuarioId)) {
            throw new ResourceNotFoundException("Usuario no encontrado con ID: " + usuarioId);
        }
        return cotizacionRepository.findByUsuarioId(usuarioId).stream()
                .map(cotizacionMapper::toResponseDTO)
                .collect(Collectors.toList());
    }
}