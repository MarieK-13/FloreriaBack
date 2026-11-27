package com.sistema.FloreriaBack.dto.request;

import com.sistema.FloreriaBack.model.enums.TipoProducto;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ProductoFiltroDTO {
    private String nombre;
    private UUID categoriaId;
    private String ocasion;
    private String color;
    private String tamano;
    private BigDecimal precioMax;
    private Boolean soloDisponibles;
    private TipoProducto tipo;
    private Boolean destacado;
    private String sortBy;
    private String sortDir;
}
