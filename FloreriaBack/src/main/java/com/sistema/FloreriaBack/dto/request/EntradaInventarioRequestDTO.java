package com.sistema.FloreriaBack.dto.request;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.util.UUID;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class EntradaInventarioRequestDTO {
    @NotNull(message = "El producto es obligatorio")
    private UUID productoId;

    @NotNull(message = "La cantidad es obligatoria")
    @Min(value = 1, message = "La cantidad debe ser al menos 1")
    @Max(value = 10000, message = "La cantidad máxima por entrada es 10000")
    private Integer cantidad;

    @Size(max = 120, message = "El proveedor no debe superar 120 caracteres")
    private String proveedor;

    @PositiveOrZero(message = "El costo no puede ser negativo")
    private BigDecimal costoUnitario;

    @PositiveOrZero(message = "El total pagado no puede ser negativo")
    private BigDecimal costoTotal;

    @Size(max = 250, message = "La nota no debe superar 250 caracteres")
    private String nota;
}
