package com.sistema.FloreriaBack.dto.request;

import jakarta.validation.constraints.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class CampanaRequestDTO {
    @NotBlank(message = "El nombre de la campaña es obligatorio")
    @Size(max = 100, message = "El nombre no debe superar 100 caracteres")
    private String nombre;

    @Size(max = 500, message = "La descripción no debe superar 500 caracteres")
    private String descripcion;

    @NotNull(message = "La fecha de inicio es obligatoria")
    private LocalDate fechaInicio;

    @NotNull(message = "La fecha de fin es obligatoria")
    private LocalDate fechaFin;

    @NotNull(message = "El porcentaje de descuento es obligatorio")
    @Min(value = 1, message = "El descuento debe ser al menos 1%")
    @Max(value = 100, message = "El descuento no puede superar 100%")
    private Integer descuentoPorcentaje;

    private Boolean activa;

    @Size(max = 500, message = "La URL de imagen no debe superar 500 caracteres")
    private String imagenUrl;

    private List<UUID> productoIds;
}
