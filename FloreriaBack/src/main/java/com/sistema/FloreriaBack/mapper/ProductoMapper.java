package com.sistema.FloreriaBack.mapper;

import com.sistema.FloreriaBack.dto.ComponenteProductoDTO;
import com.sistema.FloreriaBack.dto.request.ProductoRequestDTO;
import com.sistema.FloreriaBack.dto.response.ProductoResponseDTO;
import com.sistema.FloreriaBack.model.Categoria;
import com.sistema.FloreriaBack.model.ComponenteProducto;
import com.sistema.FloreriaBack.model.Producto;
import com.sistema.FloreriaBack.model.enums.TipoProducto;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.stream.Collectors;

@Component
public class ProductoMapper {

    public Producto toEntity(ProductoRequestDTO dto, Categoria categoria) {
        List<ComponenteProducto> componentes = dto.getComponentes() == null
                ? new ArrayList<>()
                : dto.getComponentes().stream()
                        .map(c -> new ComponenteProducto(c.getCantidad(), c.getDescripcion()))
                        .collect(Collectors.toList());

        TipoProducto tipo = dto.getTipo() != null ? dto.getTipo() : TipoProducto.PRODUCTO;

        return Producto.builder()
                .nombre(dto.getNombre())
                .descripcion(dto.getDescripcion())
                .precio(dto.getPrecio())
                .precioReferencia(dto.getPrecioReferencia())
                .descuentoPorcentaje(dto.getDescuentoPorcentaje())
                .tipo(tipo)
                .destacado(Boolean.TRUE.equals(dto.getDestacado()))
                .stock(dto.getStock())
                .disponible(dto.getStock() != null && dto.getStock() > 0)
                .color(dto.getColor())
                .tamano(dto.getTamano())
                .imagenUrl(dto.getImagenUrl())
                .imagenesGaleria(dto.getImagenesGaleria() != null ? new ArrayList<>(dto.getImagenesGaleria()) : new ArrayList<>())
                .ocasiones(dto.getOcasiones() != null ? new HashSet<>(dto.getOcasiones()) : new HashSet<>())
                .componentes(componentes)
                .fechaValidez(dto.getFechaValidez())
                .categoria(categoria)
                .build();
    }

    public ProductoResponseDTO toResponseDTO(Producto p) {
        List<ComponenteProductoDTO> componentesDTO = p.getComponentes() == null
                ? new ArrayList<>()
                : p.getComponentes().stream()
                        .map(c -> new ComponenteProductoDTO(c.getCantidad(), c.getDescripcion()))
                        .collect(Collectors.toList());

        TipoProducto tipo = p.getTipo() != null ? p.getTipo() : TipoProducto.PRODUCTO;
        Integer packsRestantes = tipo == TipoProducto.PACK ? p.getStock() : null;

        return ProductoResponseDTO.builder()
                .id(p.getId())
                .nombre(p.getNombre())
                .descripcion(p.getDescripcion())
                .precio(p.getPrecio())
                .precioReferencia(p.getPrecioReferencia())
                .descuentoPorcentaje(p.getDescuentoPorcentaje())
                .tipo(tipo)
                .destacado(Boolean.TRUE.equals(p.getDestacado()))
                .packsRestantes(packsRestantes)
                .stock(p.getStock())
                .disponible(p.getDisponible())
                .color(p.getColor())
                .tamano(p.getTamano())
                .imagenUrl(p.getImagenUrl())
                .imagenesGaleria(p.getImagenesGaleria() != null ? new ArrayList<>(p.getImagenesGaleria()) : new ArrayList<>())
                .ocasiones(p.getOcasiones() != null ? new HashSet<>(p.getOcasiones()) : new HashSet<>())
                .componentes(componentesDTO)
                .fechaValidez(p.getFechaValidez())
                .categoriaId(p.getCategoria() != null ? p.getCategoria().getId() : null)
                .categoriaNombre(p.getCategoria() != null ? p.getCategoria().getNombre() : null)
                .fechaCreacion(p.getFechaCreacion())
                .build();
    }
}