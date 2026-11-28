package com.sistema.FloreriaBack.service;

import com.sistema.FloreriaBack.dto.request.EntradaInventarioRequestDTO;
import com.sistema.FloreriaBack.dto.response.MovimientoInventarioDTO;
import com.sistema.FloreriaBack.model.MovimientoInventario;
import com.sistema.FloreriaBack.model.Producto;
import com.sistema.FloreriaBack.repository.MovimientoInventarioRepository;
import com.sistema.FloreriaBack.repository.ProductoRepository;
import com.sistema.FloreriaBack.service.impl.InventarioServiceImpl;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class InventarioServiceTest {

    @Mock private ProductoRepository productoRepository;
    @Mock private MovimientoInventarioRepository movimientoRepository;

    private InventarioServiceImpl service;
    private Producto producto;

    @BeforeEach
    void setUp() {
        service = new InventarioServiceImpl(productoRepository, movimientoRepository);
        producto = Producto.builder().id(UUID.randomUUID()).nombre("Rosas blancas").stock(4).build();
        when(productoRepository.buscarPorIdParaActualizar(producto.getId())).thenReturn(Optional.of(producto));
        when(movimientoRepository.save(any(MovimientoInventario.class))).thenAnswer(inv -> inv.getArgument(0));
    }

    @Test
    @DisplayName("Entrada con total pagado: suma stock y calcula el costo por unidad")
    void entrada_ConCostoTotal_CalculaUnitario() {
        EntradaInventarioRequestDTO dto = new EntradaInventarioRequestDTO(producto.getId(), 50, "Vivero Ica", null,
                new BigDecimal("125.00"), null);

        MovimientoInventarioDTO resultado = service.registrarEntrada(dto);

        assertEquals(54, producto.getStock());
        assertEquals(0, new BigDecimal("125.00").compareTo(resultado.costoTotal()));
        assertEquals(0, new BigDecimal("2.50").compareTo(resultado.costoUnitario()));
        assertEquals("Vivero Ica", resultado.proveedor());
    }

    @Test
    @DisplayName("Entrada con costo unitario: calcula el total pagado")
    void entrada_ConCostoUnitario_CalculaTotal() {
        EntradaInventarioRequestDTO dto = new EntradaInventarioRequestDTO(producto.getId(), 12, null,
                new BigDecimal("3.20"), null, null);

        MovimientoInventarioDTO resultado = service.registrarEntrada(dto);

        assertEquals(0, new BigDecimal("38.40").compareTo(resultado.costoTotal()));
    }
}
