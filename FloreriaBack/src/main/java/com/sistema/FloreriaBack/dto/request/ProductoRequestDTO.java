package com.sistema.FloreriaBack.dto.request;

import com.sistema.FloreriaBack.dto.ComponenteProductoDTO;
import com.sistema.FloreriaBack.model.enums.Tamano;
import com.sistema.FloreriaBack.model.enums.TipoProducto;
import jakarta.validation.constraints.*;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Set;
import java.util.UUID;

@Data
public class ProductoRequestDTO {
    @NotBlank(message = "El nombre del producto es obligatorio")
    private String nombre;

    private String descripcion;

    @NotNull(message = "El precio es obligatorio")
    @Positive(message = "El precio debe ser mayor a 0")
    private BigDecimal precio;

    @Positive(message = "El precio de referencia debe ser mayor a 0")
    private BigDecimal precioReferencia;

    @Min(value = 0, message = "El descuento no puede ser negativo")
    @Max(value = 100, message = "El descuento no puede superar 100")
    private Integer descuentoPorcentaje;

    private TipoProducto tipo;

    private Boolean destacado;

    @NotNull(message = "El stock es obligatorio")
    @Min(value = 0, message = "El stock no puede ser negativo")
    private Integer stock;

    @Min(value = 0, message = "El stock mínimo no puede ser negativo")
    private Integer stockMinimo;

    private String color;
    private Tamano tamano;
    private String imagenUrl;
    private Set<String> ocasiones;

    private List<String> imagenesGaleria;
    @NotNull(message = "Debe indicar la categoría")
    private UUID categoriaId;

    private List<ComponenteProductoDTO> componentes;
    private LocalDate fechaValidez;
}