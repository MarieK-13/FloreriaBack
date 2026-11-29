package com.sistema.FloreriaBack.integration;

import com.sistema.FloreriaBack.dto.request.DetallePedidoRequestDTO;
import com.sistema.FloreriaBack.dto.request.PedidoRequestDTO;
import com.sistema.FloreriaBack.exception.BusinessRuleException;
import com.sistema.FloreriaBack.model.Categoria;
import com.sistema.FloreriaBack.model.Producto;
import com.sistema.FloreriaBack.model.Usuario;
import com.sistema.FloreriaBack.model.enums.RolUsuario;
import com.sistema.FloreriaBack.repository.CategoriaRepository;
import com.sistema.FloreriaBack.repository.PedidoRepository;
import com.sistema.FloreriaBack.repository.ProductoRepository;
import com.sistema.FloreriaBack.repository.UsuarioRepository;
import com.sistema.FloreriaBack.service.PedidoService;
import com.sistema.FloreriaBack.util.FechasPrueba;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;

import java.math.BigDecimal;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
@Import(LimpiezaBaseDatos.class)
class TransaccionRollbackIntegracionTest {
    @Autowired
    private PedidoService pedidoService;

    @Autowired
    private ProductoRepository productoRepository;

    @Autowired
    private CategoriaRepository categoriaRepository;

    @Autowired
    private UsuarioRepository usuarioRepository;

    @Autowired
    private PedidoRepository pedidoRepository;

    @Autowired
    private LimpiezaBaseDatos limpieza;

    private Usuario usuario;
    private Categoria categoria;

    @BeforeEach
    void setUp() {
        limpieza.limpiarPedidosYCatalogo();

        usuario = usuarioRepository.save(Usuario.builder()
                .nombre("Cliente Transaccional")
                .email("cliente.transaccion@test.com")
                .contrasena("HashPass123!")
                .rol(RolUsuario.CLIENTE)
                .activo(true)
                .build());

        categoria = categoriaRepository.save(Categoria.builder()
                .nombre("Flores de Temporada")
                .descripcion("Flores de estación")
                .build());
    }

    @Test
    @DisplayName("Debe revertir (rollback) el descuento de stock si falla un producto posterior por stock insuficiente")
    void crearPedido_StockInsuficienteEnSegundoItem_EjecutaRollback() {
        Producto p1 = productoRepository.save(Producto.builder()
                .nombre("Rosas Rojas")
                .descripcion("Docena de rosas")
                .precio(new BigDecimal("50.00"))
                .stock(10)
                .disponible(true)
                .categoria(categoria)
                .build());

        Producto p2 = productoRepository.save(Producto.builder()
                .nombre("Tulipanes Blancos")
                .descripcion("Ramo de tulipanes")
                .precio(new BigDecimal("70.00"))
                .stock(2)
                .disponible(true)
                .categoria(categoria)
                .build());

        DetallePedidoRequestDTO item1 = new DetallePedidoRequestDTO();
        item1.setProductoId(p1.getId());
        item1.setCantidad(4);

        DetallePedidoRequestDTO item2 = new DetallePedidoRequestDTO();
        item2.setProductoId(p2.getId());
        item2.setCantidad(8);

        PedidoRequestDTO request = new PedidoRequestDTO();
        request.setUsuarioId(usuario.getId());
        request.setFechaRecojo(FechasPrueba.proximoDiaHabil());
        request.setFranjaHoraria(com.sistema.FloreriaBack.model.enums.FranjaHoraria.TARDE);
        request.setNombreRecoge("Cliente de prueba");
        request.setDetalles(List.of(item1, item2));

        long totalPedidosAntes = pedidoRepository.count();

        BusinessRuleException excepcion = assertThrows(BusinessRuleException.class, () ->
                pedidoService.crear(request)
        );

        assertTrue(excepcion.getMessage().contains("Stock insuficiente"));

        Producto p1Recuperado = productoRepository.findById(p1.getId()).orElseThrow();
        assertEquals(10, p1Recuperado.getStock(),
                "El stock del Producto 1 debe permanecer en 10 porque la transacción hizo ROLLBACK al fallar el Producto 2");
        assertTrue(p1Recuperado.getDisponible());

        Producto p2Recuperado = productoRepository.findById(p2.getId()).orElseThrow();
        assertEquals(2, p2Recuperado.getStock(), "El stock del Producto 2 debe permanecer intacto en 2");

        long totalPedidosDespues = pedidoRepository.count();
        assertEquals(totalPedidosAntes, totalPedidosDespues,
                "No debe haberse persistido ningún pedido en la base de datos");
    }
}
