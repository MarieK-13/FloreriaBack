package com.sistema.FloreriaBack.integration;

import com.sistema.FloreriaBack.dto.request.DetallePedidoRequestDTO;
import com.sistema.FloreriaBack.dto.request.PedidoRequestDTO;
import com.sistema.FloreriaBack.dto.response.PedidoResponseDTO;
import com.sistema.FloreriaBack.exception.BusinessRuleException;
import com.sistema.FloreriaBack.model.Categoria;
import com.sistema.FloreriaBack.model.Producto;
import com.sistema.FloreriaBack.model.Usuario;
import com.sistema.FloreriaBack.model.enums.EstadoPedido;
import com.sistema.FloreriaBack.model.enums.RolUsuario;
import com.sistema.FloreriaBack.repository.CategoriaRepository;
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
import java.util.UUID;
import java.util.concurrent.*;

import static org.junit.jupiter.api.Assertions.assertEquals;

@SpringBootTest
@Import(LimpiezaBaseDatos.class)
class CancelacionConcurrenteIntegracionTest {
    @Autowired
    private PedidoService pedidoService;

    @Autowired
    private ProductoRepository productoRepository;

    @Autowired
    private CategoriaRepository categoriaRepository;

    @Autowired
    private UsuarioRepository usuarioRepository;

    @Autowired
    private LimpiezaBaseDatos limpieza;

    private Usuario cliente;
    private Producto producto;

    @BeforeEach
    void setUp() {
        limpieza.limpiarPedidosYCatalogo();

        String sufijo = UUID.randomUUID().toString().substring(0, 8);
        cliente = usuarioRepository.save(Usuario.builder()
                .nombre("Cliente Concurrencia")
                .email("concurrencia." + sufijo + "@test.com")
                .contrasena("Password123!")
                .rol(RolUsuario.CLIENTE)
                .activo(true)
                .build());

        Categoria categoria = categoriaRepository.save(Categoria.builder()
                .nombre("Categoria Concurrencia " + sufijo)
                .descripcion("Pruebas de concurrencia")
                .build());

        producto = productoRepository.save(Producto.builder()
                .nombre("Rosas Concurrentes " + sufijo)
                .precio(new BigDecimal("40.00"))
                .stock(10)
                .disponible(true)
                .categoria(categoria)
                .build());
    }

    private PedidoResponseDTO crearPedidoDe(int cantidad) {
        PedidoRequestDTO request = new PedidoRequestDTO();
        request.setUsuarioId(cliente.getId());
        request.setFechaRecojo(FechasPrueba.proximoDiaHabil());
        request.setFranjaHoraria(com.sistema.FloreriaBack.model.enums.FranjaHoraria.TARDE);
        request.setNombreRecoge("Cliente de prueba");
        request.setDetalles(List.of(new DetallePedidoRequestDTO(producto.getId(), cantidad)));
        return pedidoService.crear(request);
    }

    @Test
    @DisplayName("Cancelar el mismo pedido concurrentemente solo repone el stock una vez")
    void cancelarMismoPedidoConcurrentemente_ReponeStockUnaVez() throws Exception {
        PedidoResponseDTO pedido = crearPedidoDe(2);
        assertEquals(8, productoRepository.findById(producto.getId()).orElseThrow().getStock());

        ExecutorService pool = Executors.newFixedThreadPool(2);
        CountDownLatch listo = new CountDownLatch(2);
        CountDownLatch iniciar = new CountDownLatch(1);

        Callable<Boolean> tarea = () -> {
            listo.countDown();
            iniciar.await(5, TimeUnit.SECONDS);
            try {
                pedidoService.cambiarEstado(pedido.getId(), EstadoPedido.CANCELADO, null, null);
                return true;
            } catch (BusinessRuleException e) {
                return false;
            }
        };

        Future<Boolean> f1 = pool.submit(tarea);
        Future<Boolean> f2 = pool.submit(tarea);
        listo.await(5, TimeUnit.SECONDS);
        iniciar.countDown();

        int exitos = (f1.get(10, TimeUnit.SECONDS) ? 1 : 0) + (f2.get(10, TimeUnit.SECONDS) ? 1 : 0);
        pool.shutdown();

        assertEquals(1, exitos, "Solo una cancelación debe completarse");
        assertEquals(10, productoRepository.findById(producto.getId()).orElseThrow().getStock(),
                "El stock debe volver a 10, nunca a 12");
    }

    @Test
    @DisplayName("Cancelar dos pedidos distintos concurrentemente repone el stock de ambos")
    void cancelarPedidosDistintosConcurrentemente_ReponeStockDeAmbos() throws Exception {
        PedidoResponseDTO pedido1 = crearPedidoDe(2);
        PedidoResponseDTO pedido2 = crearPedidoDe(2);
        assertEquals(6, productoRepository.findById(producto.getId()).orElseThrow().getStock());

        ExecutorService pool = Executors.newFixedThreadPool(2);
        CountDownLatch listo = new CountDownLatch(2);
        CountDownLatch iniciar = new CountDownLatch(1);

        Callable<Boolean> tarea1 = () -> {
            listo.countDown();
            iniciar.await(5, TimeUnit.SECONDS);
            pedidoService.cambiarEstado(pedido1.getId(), EstadoPedido.CANCELADO, null, null);
            return true;
        };

        Callable<Boolean> tarea2 = () -> {
            listo.countDown();
            iniciar.await(5, TimeUnit.SECONDS);
            pedidoService.cambiarEstado(pedido2.getId(), EstadoPedido.CANCELADO, null, null);
            return true;
        };

        Future<Boolean> f1 = pool.submit(tarea1);
        Future<Boolean> f2 = pool.submit(tarea2);
        listo.await(5, TimeUnit.SECONDS);
        iniciar.countDown();

        f1.get(10, TimeUnit.SECONDS);
        f2.get(10, TimeUnit.SECONDS);
        pool.shutdown();

        assertEquals(10, productoRepository.findById(producto.getId()).orElseThrow().getStock(),
                "El stock debe recuperar los 4 productos de ambos pedidos");
    }
}
