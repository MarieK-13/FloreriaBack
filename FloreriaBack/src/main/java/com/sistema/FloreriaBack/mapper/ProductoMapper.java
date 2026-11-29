package com.sistema.FloreriaBack.mapper;

import com.sistema.FloreriaBack.dto.ComponenteProductoDTO;
import com.sistema.FloreriaBack.dto.request.ProductoRequestDTO;
import com.sistema.FloreriaBack.dto.response.ProductoResponseDTO;
import com.sistema.FloreriaBack.model.Categoria;
import com.sistema.FloreriaBack.model.Color;
import com.sistema.FloreriaBack.model.ComponenteProducto;
import com.sistema.FloreriaBack.model.Ocasion;
import com.sistema.FloreriaBack.model.Producto;
import com.sistema.FloreriaBack.model.enums.TipoProducto;
import com.sistema.FloreriaBack.util.Precios;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.List;
import java.util.Set;
import java.util.TreeSet;
import java.util.stream.Collectors;

@Component
public class ProductoMapper {

    private static final int STOCK_MINIMO_POR_DEFECTO = 5;

    public Producto toEntity(ProductoRequestDTO dto, Categoria categoria, Color color, Set<Ocasion> ocasiones) {
        Producto producto = Producto.builder()
                .stock(dto.getStock())
                .stockMinimo(dto.getStockMinimo() != null ? dto.getStockMinimo() : STOCK_MINIMO_POR_DEFECTO)
                .build();
        actualizarEntidad(producto, dto, categoria, color, ocasiones);
        return producto;
    }

    public void actualizarEntidad(Producto producto, ProductoRequestDTO dto, Categoria categoria,
                                  Color color, Set<Ocasion> ocasiones) {
        producto.setNombre(dto.getNombre());
        producto.setDescripcion(dto.getDescripcion());
        producto.setPrecio(dto.getPrecio());
        producto.setPrecioReferencia(dto.getPrecioReferencia());
        producto.setDescuentoPorcentaje(dto.getDescuentoPorcentaje());
        producto.setTipo(dto.getTipo() != null ? dto.getTipo() : TipoProducto.PRODUCTO);
        producto.setDestacado(Boolean.TRUE.equals(dto.getDestacado()));
        if (dto.getStockMinimo() != null) {
            producto.setStockMinimo(dto.getStockMinimo());
        }
        producto.setDisponible(producto.getStock() != null && producto.getStock() > 0);
        producto.setColor(color);
        producto.setTamano(dto.getTamano());
        producto.setImagenUrl(dto.getImagenUrl());
        producto.setFechaValidez(dto.getFechaValidez());
        producto.setCategoria(categoria);

        producto.getImagenesGaleria().clear();
        if (dto.getImagenesGaleria() != null) {
            producto.getImagenesGaleria().addAll(dto.getImagenesGaleria());
        }

        producto.getOcasiones().clear();
        producto.getOcasiones().addAll(ocasiones);

        producto.getComponentes().clear();
        if (dto.getComponentes() != null) {
            dto.getComponentes().forEach(
                    c -> producto.getComponentes().add(new ComponenteProducto(c.getCantidad(), c.getDescripcion())));
        }
    }

    public ProductoResponseDTO toResponseDTO(Producto p) {
        return toResponseDTO(p, p.getDescuentoPorcentaje() != null ? p.getDescuentoPorcentaje() : 0);
    }

    public ProductoResponseDTO toResponseDTO(Producto p, int descuentoAplicado) {
        List<ComponenteProductoDTO> componentes = p.getComponentes() == null
                ? new ArrayList<>()
                : p.getComponentes().stream()
                        .map(c -> new ComponenteProductoDTO(c.getCantidad(), c.getDescripcion()))
                        .collect(Collectors.toList());

        Set<String> ocasiones = p.getOcasiones() == null
                ? new TreeSet<>()
                : p.getOcasiones().stream().map(Ocasion::getNombre).collect(Collectors.toCollection(TreeSet::new));

        TipoProducto tipo = p.getTipo() != null ? p.getTipo() : TipoProducto.PRODUCTO;

        return ProductoResponseDTO.builder()
                .id(p.getId())
                .nombre(p.getNombre())
                .descripcion(p.getDescripcion())
                .precio(p.getPrecio())
                .precioReferencia(p.getPrecioReferencia())
                .descuentoPorcentaje(p.getDescuentoPorcentaje())
                .descuentoAplicado(descuentoAplicado)
                .precioFinal(Precios.conDescuento(p.getPrecio(), descuentoAplicado))
                .tipo(tipo)
                .destacado(Boolean.TRUE.equals(p.getDestacado()))
                .packsRestantes(tipo == TipoProducto.PACK ? p.getStock() : null)
                .stock(p.getStock())
                .stockMinimo(p.getStockMinimo())
                .disponible(p.getDisponible())
                .color(p.getColor() != null ? p.getColor().getNombre() : null)
                .colorHex(p.getColor() != null ? p.getColor().getHex() : null)
                .tamano(p.getTamano())
                .imagenUrl(p.getImagenUrl())
                .imagenesGaleria(p.getImagenesGaleria() != null ? new ArrayList<>(p.getImagenesGaleria()) : new ArrayList<>())
                .ocasiones(ocasiones)
                .componentes(componentes)
                .fechaValidez(p.getFechaValidez())
                .categoriaId(p.getCategoria() != null ? p.getCategoria().getId() : null)
                .categoriaNombre(p.getCategoria() != null ? p.getCategoria().getNombre() : null)
                .fechaCreacion(p.getFechaCreacion())
                .build();
    }
}
