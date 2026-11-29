package com.sistema.FloreriaBack.dto.response;

import com.sistema.FloreriaBack.dto.ComponenteProductoDTO;
import com.sistema.FloreriaBack.model.enums.Tamano;
import com.sistema.FloreriaBack.model.enums.TipoProducto;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Set;
import java.util.UUID;

@Data
@Builder
@AllArgsConstructor
public class ProductoResponseDTO {
    private UUID id;
    private String nombre;
    private String descripcion;
    private BigDecimal precio;
    private BigDecimal precioReferencia;
    private Integer descuentoPorcentaje;
    private Integer descuentoAplicado;
    private BigDecimal precioFinal;
    private TipoProducto tipo;
    private Boolean destacado;
    private Integer packsRestantes;
    private Integer stock;
    private Integer stockMinimo;
    private Boolean disponible;
    private String color;
    private String colorHex;
    private Tamano tamano;
    private String imagenUrl;
    private List<String> imagenesGaleria;
    private Set<String> ocasiones;
    private List<ComponenteProductoDTO> componentes;
    private LocalDate fechaValidez;
    private UUID categoriaId;
    private String categoriaNombre;
    private LocalDateTime fechaCreacion;
}