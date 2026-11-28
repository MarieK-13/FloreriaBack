package com.sistema.FloreriaBack.integration;

import com.sistema.FloreriaBack.repository.CategoriaRepository;
import com.sistema.FloreriaBack.repository.CodigoRecuperacionRepository;
import com.sistema.FloreriaBack.repository.MovimientoInventarioRepository;
import com.sistema.FloreriaBack.repository.NotificacionRepository;
import com.sistema.FloreriaBack.repository.PedidoHistorialRepository;
import com.sistema.FloreriaBack.repository.PedidoRepository;
import com.sistema.FloreriaBack.repository.ProductoRepository;
import com.sistema.FloreriaBack.repository.UsuarioRepository;
import org.springframework.boot.test.context.TestComponent;

@TestComponent
class LimpiezaBaseDatos {
    private final MovimientoInventarioRepository movimientoRepository;
    private final PedidoHistorialRepository historialRepository;
    private final NotificacionRepository notificacionRepository;
    private final CodigoRecuperacionRepository codigoRecuperacionRepository;
    private final PedidoRepository pedidoRepository;
    private final ProductoRepository productoRepository;
    private final CategoriaRepository categoriaRepository;
    private final UsuarioRepository usuarioRepository;

    LimpiezaBaseDatos(MovimientoInventarioRepository movimientoRepository,
                      PedidoHistorialRepository historialRepository,
                      NotificacionRepository notificacionRepository,
                      CodigoRecuperacionRepository codigoRecuperacionRepository,
                      PedidoRepository pedidoRepository,
                      ProductoRepository productoRepository,
                      CategoriaRepository categoriaRepository,
                      UsuarioRepository usuarioRepository) {
        this.movimientoRepository = movimientoRepository;
        this.historialRepository = historialRepository;
        this.notificacionRepository = notificacionRepository;
        this.codigoRecuperacionRepository = codigoRecuperacionRepository;
        this.pedidoRepository = pedidoRepository;
        this.productoRepository = productoRepository;
        this.categoriaRepository = categoriaRepository;
        this.usuarioRepository = usuarioRepository;
    }

    void limpiarPedidosYCatalogo() {
        movimientoRepository.deleteAllInBatch();
        historialRepository.deleteAllInBatch();
        notificacionRepository.deleteAllInBatch();
        codigoRecuperacionRepository.deleteAllInBatch();
        pedidoRepository.deleteAll();
        productoRepository.deleteAll();
        categoriaRepository.deleteAll();
        usuarioRepository.deleteAll();
    }
}
