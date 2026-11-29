package com.sistema.FloreriaBack.service;

import com.sistema.FloreriaBack.dto.ComponenteProductoDTO;
import com.sistema.FloreriaBack.dto.request.ProductoRequestDTO;
import com.sistema.FloreriaBack.dto.response.ProductoResponseDTO;
import com.sistema.FloreriaBack.exception.BusinessRuleException;
import com.sistema.FloreriaBack.exception.ResourceNotFoundException;
import com.sistema.FloreriaBack.mapper.ProductoMapper;
import com.sistema.FloreriaBack.model.Categoria;
import com.sistema.FloreriaBack.model.Color;
import com.sistema.FloreriaBack.model.DetalleProducto;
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
import com.sistema.FloreriaBack.service.impl.ProductoServiceImpl;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InOrder;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class ProductoServiceTest {
    @Mock
    private ProductoRepository productoRepository;

    @Mock
    private CategoriaRepository categoriaRepository;

    @Mock
    private DetallePedidoRepository detallePedidoRepository;

    @Mock
    private ItemCotizacionRepository itemCotizacionRepository;

    @Mock
    private DetalleProductoRepository detalleProductoRepository;

    @Mock
    private FavoritoRepository favoritoRepository;

    @Mock
    private ColorRepository colorRepository;

    @Mock
    private OcasionRepository ocasionRepository;

    @Mock
    private CampanaRepository campanaRepository;

    private ProductoMapper productoMapper;

    private ProductoServiceImpl productoService;

    private Categoria categoria;
    private Producto producto;
    private ProductoRequestDTO requestDTO;
    private UUID productoId;
    private UUID categoriaId;

    @BeforeEach
    void setUp() {
        productoMapper = new ProductoMapper();
        productoService = new ProductoServiceImpl(
                productoRepository,
                categoriaRepository,
                productoMapper,
                detallePedidoRepository,
                itemCotizacionRepository,
                detalleProductoRepository,
                favoritoRepository,
                colorRepository,
                ocasionRepository,
                campanaRepository,
                new CalculadoraPrecios(campanaRepository)
        );

        productoId = UUID.randomUUID();
        categoriaId = UUID.randomUUID();

        categoria = Categoria.builder()
                .id(categoriaId)
                .nombre("Flores")
                .descripcion("Categoría de flores")
                .build();

        producto = Producto.builder()
                .id(productoId)
                .nombre("Rosas Rojas")
                .descripcion("Ramo de 12 rosas rojas")
                .precio(new BigDecimal("25.00"))
                .stock(10)
                .disponible(true)
                .color(Color.builder().id(UUID.randomUUID()).nombre("Rojo").hex("#C0392B").build())
                .tamano(Tamano.GRANDE)
                .categoria(categoria)
                .build();

        requestDTO = new ProductoRequestDTO();
        requestDTO.setNombre("Rosas Rojas");
        requestDTO.setDescripcion("Ramo de 12 rosas rojas");
        requestDTO.setPrecio(new BigDecimal("25.00"));
        requestDTO.setStock(10);
        requestDTO.setColor("Rojo");
        requestDTO.setTamano(Tamano.GRANDE);
        requestDTO.setCategoriaId(categoriaId);

        lenient().when(colorRepository.findByNombreIgnoreCase("Rojo"))
                .thenReturn(Optional.of(Color.builder().id(UUID.randomUUID()).nombre("Rojo").hex("#C0392B").build()));
        lenient().when(campanaRepository.findByProductosId(any())).thenReturn(List.of());
    }

    @Test
    @DisplayName("Debe registrar un producto exitosamente")
    void registrar_Exitoso() {
        when(categoriaRepository.findById(categoriaId)).thenReturn(Optional.of(categoria));
        when(productoRepository.save(any(Producto.class))).thenReturn(producto);

        ProductoResponseDTO resultado = productoService.registrar(requestDTO);

        assertNotNull(resultado);
        assertEquals("Rosas Rojas", resultado.getNombre());
        assertEquals(categoriaId, resultado.getCategoriaId());
        assertEquals("Flores", resultado.getCategoriaNombre());
        assertEquals(0, new BigDecimal("25.00").compareTo(resultado.getPrecio()));

        verify(categoriaRepository, times(1)).findById(categoriaId);
        verify(productoRepository, times(1)).save(any(Producto.class));
    }

    @Test
    @DisplayName("Debe lanzar ResourceNotFoundException al registrar con categoría inexistente")
    void registrar_CategoriaNoEncontrada_LanzaExcepcion() {
        when(categoriaRepository.findById(categoriaId)).thenReturn(Optional.empty());

        assertThrows(ResourceNotFoundException.class,
                () -> productoService.registrar(requestDTO));

        verify(categoriaRepository, times(1)).findById(categoriaId);
        verify(productoRepository, never()).save(any());
    }

    @Test
    @DisplayName("Debe listar todos los productos")
    void listar_Exitoso() {
        when(productoRepository.findAllByOrderByFechaCreacionDesc()).thenReturn(List.of(producto));

        List<ProductoResponseDTO> resultado = productoService.listar();

        assertNotNull(resultado);
        assertEquals(1, resultado.size());
        assertEquals("Rosas Rojas", resultado.get(0).getNombre());

        verify(productoRepository, times(1)).findAllByOrderByFechaCreacionDesc();
    }

    @Test
    @DisplayName("Debe buscar un producto por ID exitosamente")
    void buscarPorId_Exitoso() {
        when(productoRepository.findById(productoId)).thenReturn(Optional.of(producto));

        ProductoResponseDTO resultado = productoService.buscarPorId(productoId);

        assertNotNull(resultado);
        assertEquals(productoId, resultado.getId());
        assertEquals("Rosas Rojas", resultado.getNombre());

        verify(productoRepository, times(1)).findById(productoId);
    }

    @Test
    @DisplayName("Debe lanzar ResourceNotFoundException al buscar por ID inexistente")
    void buscarPorId_NoEncontrado_LanzaExcepcion() {
        when(productoRepository.findById(productoId)).thenReturn(Optional.empty());

        assertThrows(ResourceNotFoundException.class,
                () -> productoService.buscarPorId(productoId));

        verify(productoRepository, times(1)).findById(productoId);
    }

    @Test
    @DisplayName("Debe listar productos por categoría exitosamente")
    void listarPorCategoria_Exitoso() {
        when(productoRepository.findByCategoriaId(categoriaId)).thenReturn(List.of(producto));

        List<ProductoResponseDTO> resultado = productoService.listarPorCategoria(categoriaId);

        assertNotNull(resultado);
        assertEquals(1, resultado.size());
        assertEquals("Flores", resultado.get(0).getCategoriaNombre());

        verify(productoRepository, times(1)).findByCategoriaId(categoriaId);
    }

    @Test
    @DisplayName("Debe actualizar un producto exitosamente")
    void actualizar_Exitoso() {
        when(productoRepository.findById(productoId)).thenReturn(Optional.of(producto));
        when(categoriaRepository.findById(categoriaId)).thenReturn(Optional.of(categoria));
        when(productoRepository.save(any(Producto.class))).thenReturn(producto);

        requestDTO.setNombre("Rosas Blancas");
        ProductoResponseDTO resultado = productoService.actualizar(productoId, requestDTO);

        assertNotNull(resultado);
        verify(productoRepository, times(1)).findById(productoId);
        verify(categoriaRepository, times(1)).findById(categoriaId);
        verify(productoRepository, times(1)).save(any(Producto.class));
    }

    @Test
    @DisplayName("Actualizar: el stock no cambia, solo se mueve desde Inventario")
    void actualizar_NoPisaElStock() {
        producto.setStock(7);
        requestDTO.setStock(50);

        when(productoRepository.findById(productoId)).thenReturn(Optional.of(producto));
        when(categoriaRepository.findById(categoriaId)).thenReturn(Optional.of(categoria));
        when(productoRepository.save(any(Producto.class))).thenAnswer(inv -> inv.getArgument(0));

        ProductoResponseDTO resultado = productoService.actualizar(productoId, requestDTO);

        assertEquals(7, producto.getStock().intValue());
        assertEquals(7, resultado.getStock().intValue());
    }

    @Test
    @DisplayName("Actualizar: si imagenesGaleria llega null, limpia la lista sin dejarla en null")
    void actualizar_ImagenesGaleriaNull_LimpiaSinAnularColeccion() {
        producto.getImagenesGaleria().add("https://ejemplo.com/vieja.jpg");
        requestDTO.setImagenesGaleria(null);

        when(productoRepository.findById(productoId)).thenReturn(Optional.of(producto));
        when(categoriaRepository.findById(categoriaId)).thenReturn(Optional.of(categoria));
        when(productoRepository.save(any(Producto.class))).thenAnswer(inv -> inv.getArgument(0));

        ProductoResponseDTO resultado = productoService.actualizar(productoId, requestDTO);

        assertNotNull(producto.getImagenesGaleria());
        assertTrue(producto.getImagenesGaleria().isEmpty());
        assertNotNull(resultado.getImagenesGaleria());
        assertTrue(resultado.getImagenesGaleria().isEmpty());
    }

    @Test
    @DisplayName("Debe lanzar ResourceNotFoundException al actualizar un producto inexistente")
    void actualizar_ProductoNoEncontrado_LanzaExcepcion() {
        when(productoRepository.findById(productoId)).thenReturn(Optional.empty());

        assertThrows(ResourceNotFoundException.class,
                () -> productoService.actualizar(productoId, requestDTO));

        verify(productoRepository, never()).save(any());
    }

    @Test
    @DisplayName("Debe eliminar un producto exitosamente")
    void eliminar_Exitoso() {
        when(productoRepository.existsById(productoId)).thenReturn(true);
        when(detallePedidoRepository.existsByProductoId(productoId)).thenReturn(false);
        when(itemCotizacionRepository.existsByProductoId(productoId)).thenReturn(false);
        when(detalleProductoRepository.findByProductoId(productoId)).thenReturn(Optional.empty());

        productoService.eliminar(productoId);

        verify(productoRepository, times(1)).existsById(productoId);
        verify(favoritoRepository, times(1)).deleteAllByProductoId(productoId);
        verify(productoRepository, times(1)).deleteById(productoId);
    }

    @Test
    @DisplayName("Debe lanzar ResourceNotFoundException al eliminar un producto inexistente")
    void eliminar_ProductoNoEncontrado_LanzaExcepcion() {
        when(productoRepository.existsById(productoId)).thenReturn(false);

        assertThrows(ResourceNotFoundException.class,
                () -> productoService.eliminar(productoId));

        verify(productoRepository, never()).deleteById(any());
    }

    @Test
    @DisplayName("Eliminar: bloquea con 400 si el producto está en un pedido (evita el error 500 de clave foránea)")
    void eliminar_ProductoEnPedido_LanzaExcepcion() {
        when(productoRepository.existsById(productoId)).thenReturn(true);
        when(detallePedidoRepository.existsByProductoId(productoId)).thenReturn(true);

        BusinessRuleException ex = assertThrows(BusinessRuleException.class,
                () -> productoService.eliminar(productoId));

        assertTrue(ex.getMessage().contains("pedidos o cotizaciones asociados"));
        verify(productoRepository, never()).deleteById(any());
        verify(detalleProductoRepository, never()).delete(any());
    }

    @Test
    @DisplayName("Eliminar: bloquea con 400 si el producto está en una cotización")
    void eliminar_ProductoEnCotizacion_LanzaExcepcion() {
        when(productoRepository.existsById(productoId)).thenReturn(true);
        when(detallePedidoRepository.existsByProductoId(productoId)).thenReturn(false);
        when(itemCotizacionRepository.existsByProductoId(productoId)).thenReturn(true);

        assertThrows(BusinessRuleException.class, () -> productoService.eliminar(productoId));

        verify(productoRepository, never()).deleteById(any());
    }

    @Test
    @DisplayName("Eliminar: si el producto tiene ficha técnica, se borra primero la ficha y luego el producto")
    void eliminar_ConFichaTecnica_BorraFichaPrimero() {
        DetalleProducto ficha = DetalleProducto.builder().id(UUID.randomUUID()).producto(producto).build();
        when(productoRepository.existsById(productoId)).thenReturn(true);
        when(detallePedidoRepository.existsByProductoId(productoId)).thenReturn(false);
        when(itemCotizacionRepository.existsByProductoId(productoId)).thenReturn(false);
        when(detalleProductoRepository.findByProductoId(productoId)).thenReturn(Optional.of(ficha));

        productoService.eliminar(productoId);

        InOrder orden = inOrder(detalleProductoRepository, favoritoRepository, productoRepository);
        orden.verify(detalleProductoRepository).delete(ficha);
        orden.verify(favoritoRepository).deleteAllByProductoId(productoId);
        orden.verify(productoRepository).deleteById(productoId);
    }

    @Test
    @DisplayName("Registrar PACK: sin componentes lanza BusinessRuleException")
    void registrar_PackSinComponentes_LanzaExcepcion() {
        requestDTO.setTipo(TipoProducto.PACK);
        requestDTO.setPrecioReferencia(new BigDecimal("40.00"));
        requestDTO.setComponentes(List.of());

        BusinessRuleException ex = assertThrows(BusinessRuleException.class,
                () -> productoService.registrar(requestDTO));

        assertTrue(ex.getMessage().contains("componentes"));
        verify(productoRepository, never()).save(any());
    }

    @Test
    @DisplayName("Registrar PACK: con precioReferencia menor o igual al precio lanza BusinessRuleException")
    void registrar_PackPrecioReferenciaInvalido_LanzaExcepcion() {
        requestDTO.setTipo(TipoProducto.PACK);
        requestDTO.setPrecio(new BigDecimal("50.00"));
        requestDTO.setPrecioReferencia(new BigDecimal("50.00"));
        requestDTO.setComponentes(List.of(new ComponenteProductoDTO(12, "Rosas rojas")));

        BusinessRuleException ex = assertThrows(BusinessRuleException.class,
                () -> productoService.registrar(requestDTO));

        assertTrue(ex.getMessage().contains("valor por separado"));
        verify(productoRepository, never()).save(any());
    }

    @Test
    @DisplayName("Registrar PACK válido guarda tipo PACK y devuelve packsRestantes")
    void registrar_PackValido_Exitoso() {
        requestDTO.setTipo(TipoProducto.PACK);
        requestDTO.setPrecio(new BigDecimal("80.00"));
        requestDTO.setPrecioReferencia(new BigDecimal("100.00"));
        requestDTO.setDescuentoPorcentaje(20);
        requestDTO.setDestacado(true);
        requestDTO.setComponentes(List.of(new ComponenteProductoDTO(12, "Rosas rojas")));

        when(categoriaRepository.findById(categoriaId)).thenReturn(Optional.of(categoria));
        when(productoRepository.save(any(Producto.class))).thenAnswer(inv -> inv.getArgument(0));

        ProductoResponseDTO resultado = productoService.registrar(requestDTO);

        assertEquals(TipoProducto.PACK, resultado.getTipo());
        assertEquals(10, resultado.getPacksRestantes());
        assertTrue(resultado.getDestacado());
        assertEquals(20, resultado.getDescuentoPorcentaje());
    }

    @Test
    @DisplayName("Registrar con color inexistente en catálogo lanza BusinessRuleException")
    void registrar_ColorInvalido_LanzaExcepcion() {
        requestDTO.setColor("Fucsia");
        when(colorRepository.findByNombreIgnoreCase("Fucsia")).thenReturn(Optional.empty());

        BusinessRuleException ex = assertThrows(BusinessRuleException.class,
                () -> productoService.registrar(requestDTO));

        assertTrue(ex.getMessage().contains("Color no válido"));
        verify(productoRepository, never()).save(any());
    }

    @Test
    @DisplayName("Registrar normaliza color y ocasiones al nombre canónico del catálogo")
    void registrar_NormalizaColorYOcasiones() {
        requestDTO.setColor("rojo");
        requestDTO.setOcasiones(Set.of("aniversario"));
        when(colorRepository.findByNombreIgnoreCase("rojo"))
                .thenReturn(Optional.of(Color.builder().id(UUID.randomUUID()).nombre("Rojo").hex("#C0392B").build()));
        when(ocasionRepository.findByNombreIgnoreCase("aniversario"))
                .thenReturn(Optional.of(Ocasion.builder().id(UUID.randomUUID()).nombre("Aniversario").build()));
        when(categoriaRepository.findById(categoriaId)).thenReturn(Optional.of(categoria));
        when(productoRepository.save(any(Producto.class))).thenAnswer(inv -> inv.getArgument(0));

        ProductoResponseDTO resultado = productoService.registrar(requestDTO);

        assertEquals("Rojo", resultado.getColor());
        assertTrue(resultado.getOcasiones().contains("Aniversario"));
    }
}
