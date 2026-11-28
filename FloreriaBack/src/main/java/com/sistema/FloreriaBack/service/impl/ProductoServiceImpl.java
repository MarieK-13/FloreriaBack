package com.sistema.FloreriaBack.service.impl;

import com.sistema.FloreriaBack.dto.request.ProductoFiltroDTO;
import com.sistema.FloreriaBack.dto.request.ProductoRequestDTO;
import com.sistema.FloreriaBack.dto.response.ProductoResponseDTO;
import com.sistema.FloreriaBack.exception.BusinessRuleException;
import com.sistema.FloreriaBack.exception.ResourceNotFoundException;
import com.sistema.FloreriaBack.mapper.ProductoMapper;
import com.sistema.FloreriaBack.model.Campana;
import com.sistema.FloreriaBack.model.Categoria;
import com.sistema.FloreriaBack.model.Color;
import com.sistema.FloreriaBack.model.Ocasion;
import com.sistema.FloreriaBack.model.Producto;
import com.sistema.FloreriaBack.model.enums.Tamano;
import com.sistema.FloreriaBack.model.enums.TipoProducto;
import com.sistema.FloreriaBack.repository.CampanaRepository;
import com.sistema.FloreriaBack.repository.CategoriaRepository;
import com.sistema.FloreriaBack.repository.ColorRepository;
import com.sistema.FloreriaBack.repository.DetallePedidoRepository;
import com.sistema.FloreriaBack.repository.DetalleProductoRepository;
import com.sistema.FloreriaBack.repository.FavoritoRepository;
import com.sistema.FloreriaBack.repository.ItemCotizacionRepository;
import com.sistema.FloreriaBack.repository.OcasionRepository;
import com.sistema.FloreriaBack.repository.ProductoRepository;
import com.sistema.FloreriaBack.service.ProductoService;
import com.sistema.FloreriaBack.specification.ProductoSpecification;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
public class ProductoServiceImpl implements ProductoService {
    private static final BigDecimal PRECIO_MAXIMO_POR_DEFECTO = new BigDecimal("99999999.99");

    private final ProductoRepository repository;
    private final CategoriaRepository categoriaRepository;
    private final ProductoMapper mapper;
    private final DetallePedidoRepository detallePedidoRepository;
    private final ItemCotizacionRepository itemCotizacionRepository;
    private final DetalleProductoRepository detalleProductoRepository;
    private final FavoritoRepository favoritoRepository;
    private final ColorRepository colorRepository;
    private final OcasionRepository ocasionRepository;
    private final CampanaRepository campanaRepository;

    public ProductoServiceImpl(ProductoRepository repository,
            CategoriaRepository categoriaRepository,
            ProductoMapper mapper,
            DetallePedidoRepository detallePedidoRepository,
            ItemCotizacionRepository itemCotizacionRepository,
            DetalleProductoRepository detalleProductoRepository,
            FavoritoRepository favoritoRepository,
            ColorRepository colorRepository,
            OcasionRepository ocasionRepository,
            CampanaRepository campanaRepository) {
        this.repository = repository;
        this.categoriaRepository = categoriaRepository;
        this.mapper = mapper;
        this.detallePedidoRepository = detallePedidoRepository;
        this.itemCotizacionRepository = itemCotizacionRepository;
        this.detalleProductoRepository = detalleProductoRepository;
        this.favoritoRepository = favoritoRepository;
        this.colorRepository = colorRepository;
        this.ocasionRepository = ocasionRepository;
        this.campanaRepository = campanaRepository;
    }

    @Override
    @Transactional
    public ProductoResponseDTO registrar(ProductoRequestDTO dto) {
        validarPack(dto);
        Color color = resolverColor(dto.getColor());
        Set<Ocasion> ocasiones = resolverOcasiones(dto.getOcasiones());
        Categoria categoria = buscarCategoria(dto.getCategoriaId());
        Producto producto = mapper.toEntity(dto, categoria, color, ocasiones);
        return mapper.toResponseDTO(repository.save(producto));
    }

    @Override
    @Transactional(readOnly = true)
    public List<ProductoResponseDTO> listar() {
        return repository.findAllByOrderByFechaCreacionDesc().stream()
                .map(mapper::toResponseDTO)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public List<ProductoResponseDTO> filtrarCatalogo(ProductoFiltroDTO filtro) {
        ProductoFiltroDTO criterios = filtro != null ? filtro : new ProductoFiltroDTO();

        if (criterios.getPrecioMax() != null && criterios.getPrecioMax().signum() < 0) {
            throw new BusinessRuleException("El precio máximo no puede ser negativo");
        }

        Tamano tamanoEnum = parsearTamano(criterios.getTamano());

        Sort sort;
        if ("precio".equalsIgnoreCase(criterios.getSortBy())) {
            Sort.Direction direccion = "desc".equalsIgnoreCase(criterios.getSortDir())
                    ? Sort.Direction.DESC : Sort.Direction.ASC;
            sort = Sort.by(direccion, "precio");
        } else if ("nombre".equalsIgnoreCase(criterios.getSortBy())) {
            Sort.Direction direccion = "desc".equalsIgnoreCase(criterios.getSortDir())
                    ? Sort.Direction.DESC : Sort.Direction.ASC;
            sort = Sort.by(direccion, "nombre");
        } else {
            sort = Sort.by(Sort.Direction.DESC, "fechaCreacion");
        }
        Specification<Producto> spec = ProductoSpecification.conFiltros(criterios, tamanoEnum);

        return repository.findAll(spec, sort).stream()
                .map(mapper::toResponseDTO)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public ProductoResponseDTO buscarPorId(UUID id) {
        Producto producto = repository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Producto no encontrado: " + id));
        return mapper.toResponseDTO(producto);
    }

    @Override
    @Transactional(readOnly = true)
    public List<ProductoResponseDTO> listarPorCategoria(UUID categoriaId) {
        return repository.findByCategoriaId(categoriaId).stream()
                .map(mapper::toResponseDTO)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional
    public ProductoResponseDTO actualizar(UUID id, ProductoRequestDTO dto) {
        validarPack(dto);
        Color color = resolverColor(dto.getColor());
        Set<Ocasion> ocasiones = resolverOcasiones(dto.getOcasiones());
        Producto producto = repository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Producto no encontrado con id: " + id));
        Categoria categoria = buscarCategoria(dto.getCategoriaId());
        mapper.actualizarEntidad(producto, dto, categoria, color, ocasiones);
        return mapper.toResponseDTO(repository.save(producto));
    }

    @Override
    @Transactional
    public void eliminar(UUID id) {
        if (!repository.existsById(id)) {
            throw new ResourceNotFoundException("Producto no encontrado: " + id);
        }

        if (detallePedidoRepository.existsByProductoId(id) || itemCotizacionRepository.existsByProductoId(id)) {
            throw new BusinessRuleException(
                    "No se puede eliminar el producto porque tiene pedidos o cotizaciones asociados");
        }

        List<Campana> campanas = campanaRepository.findByProductosId(id);
        for (Campana campana : campanas) {
            campana.getProductos().removeIf(p -> p.getId().equals(id));
            campanaRepository.save(campana);
        }

        detalleProductoRepository.findByProductoId(id).ifPresent(ficha -> {
            detalleProductoRepository.delete(ficha);
            detalleProductoRepository.flush();
        });

        favoritoRepository.deleteAllByProductoId(id);

        repository.deleteById(id);
    }

    private void validarPack(ProductoRequestDTO dto) {
        if (dto.getTipo() != TipoProducto.PACK) {
            return;
        }
        if (dto.getComponentes() == null || dto.getComponentes().isEmpty()) {
            throw new BusinessRuleException("Un pack debe tener componentes");
        }
        if (dto.getPrecioReferencia() == null || dto.getPrecioReferencia().compareTo(dto.getPrecio()) <= 0) {
            throw new BusinessRuleException("El valor por separado debe ser mayor al precio del pack");
        }
    }

    private Categoria buscarCategoria(UUID categoriaId) {
        return categoriaRepository.findById(categoriaId)
                .orElseThrow(() -> new ResourceNotFoundException("Categoría no encontrada: " + categoriaId));
    }

    private Color resolverColor(String nombre) {
        if (nombre == null || nombre.isBlank()) {
            return null;
        }
        String buscado = nombre.trim();
        return colorRepository.findByNombreIgnoreCase(buscado)
                .orElseThrow(() -> new BusinessRuleException("Color no válido: " + buscado));
    }

    private Set<Ocasion> resolverOcasiones(Set<String> nombres) {
        Set<Ocasion> ocasiones = new LinkedHashSet<>();
        if (nombres == null) {
            return ocasiones;
        }
        for (String nombre : nombres) {
            if (nombre == null || nombre.isBlank()) {
                continue;
            }
            String buscado = nombre.trim();
            ocasiones.add(ocasionRepository.findByNombreIgnoreCase(buscado)
                    .orElseThrow(() -> new BusinessRuleException("Ocasión no válida: " + buscado)));
        }
        return ocasiones;
    }

    private Tamano parsearTamano(String tamano) {
        if (tamano == null || tamano.isBlank()) {
            return null;
        }
        try {
            return Tamano.valueOf(tamano.trim().toUpperCase());
        } catch (IllegalArgumentException ex) {
            throw new BusinessRuleException("Tamaño no válido: " + tamano);
        }
    }

    @Override
    @Transactional(readOnly = true)
    public List<ProductoResponseDTO> buscarPorNombreYPrecioMaximo(String nombre, BigDecimal precioMax) {
        if (precioMax != null && precioMax.signum() < 0) {
            throw new BusinessRuleException("El precio máximo no puede ser negativo");
        }
        String texto = nombre == null ? "" : nombre.trim();
        BigDecimal maximo = precioMax == null ? PRECIO_MAXIMO_POR_DEFECTO : precioMax;
        return repository.buscarPorNombreYPrecioMaximo(texto, maximo).stream()
                .map(mapper::toResponseDTO)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public List<ProductoResponseDTO> listarConStockBajo(Integer limite) {
        if (limite == null || limite < 0) {
            throw new BusinessRuleException("El límite de stock debe ser 0 o mayor");
        }
        return repository.buscarConStockBajo(limite).stream()
                .map(mapper::toResponseDTO)
                .collect(Collectors.toList());
    }
}