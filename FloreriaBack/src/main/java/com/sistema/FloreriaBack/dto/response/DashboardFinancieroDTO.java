package com.sistema.FloreriaBack.dto.response;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

public record DashboardFinancieroDTO(
        String moneda,
        String zonaHoraria,
        Periodo hoy,
        Periodo semana,
        Periodo mes,
        Periodo anio,
        List<PuntoSerie> serieUltimos30Dias,
        List<VentaMes> ventasPorMes,
        List<ProductoVendido> masVendidosMes,
        CategoriaVendida categoriaMasVendidaMes,
        long clientesActivos,
        long clientesNuevosMes,
        Rentabilidad rentabilidadMes) {

    public record Rentabilidad(BigDecimal ventas, BigDecimal compras, BigDecimal ganancia, Double margenPct,
                               BigDecimal comprasMesAnterior) {
    }

    public record Periodo(BigDecimal ingresos, long pedidos, BigDecimal ticketPromedio, Double variacionPct) {
    }

    public record PuntoSerie(LocalDate fecha, BigDecimal ingresos, long pedidos) {
    }

    public record VentaMes(String mes, BigDecimal ingresos, long pedidos) {
    }

    public record ProductoVendido(UUID productoId, String nombre, long unidades, BigDecimal ingresos) {
    }

    public record CategoriaVendida(UUID categoriaId, String nombre, BigDecimal ingresos, double porcentaje) {
    }
}
