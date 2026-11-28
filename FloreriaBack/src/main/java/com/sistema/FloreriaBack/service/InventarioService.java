package com.sistema.FloreriaBack.service;

import com.sistema.FloreriaBack.dto.request.AjusteInventarioRequestDTO;
import com.sistema.FloreriaBack.dto.request.EntradaInventarioRequestDTO;
import com.sistema.FloreriaBack.dto.response.InventarioItemDTO;
import com.sistema.FloreriaBack.dto.response.InventarioResumenDTO;
import com.sistema.FloreriaBack.dto.response.MovimientoInventarioDTO;
import com.sistema.FloreriaBack.model.Producto;
import com.sistema.FloreriaBack.model.enums.TipoMovimiento;

import java.util.List;
import java.util.UUID;

public interface InventarioService {
    InventarioResumenDTO resumen();

    List<InventarioItemDTO> listar(String estado);

    MovimientoInventarioDTO registrarEntrada(EntradaInventarioRequestDTO dto);

    MovimientoInventarioDTO registrarAjuste(AjusteInventarioRequestDTO dto);

    List<MovimientoInventarioDTO> movimientos(UUID productoId);

    void registrarMovimiento(Producto producto, TipoMovimiento tipo, int cantidad, int stockAntes, UUID pedidoId, String nota);
}
