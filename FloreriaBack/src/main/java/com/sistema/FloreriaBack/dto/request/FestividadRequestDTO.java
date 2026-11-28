package com.sistema.FloreriaBack.dto.request;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class FestividadRequestDTO {
    @NotBlank(message = "El nombre es obligatorio")
    @Size(max = 80, message = "El nombre no debe superar 80 caracteres")
    private String nombre;

    @Size(max = 60, message = "La ocasión no debe superar 60 caracteres")
    private String ocasion;

    @Size(max = 300, message = "La descripción no debe superar 300 caracteres")
    private String descripcion;

    @NotNull(message = "El mes de inicio es obligatorio")
    @Min(value = 1, message = "Mes inválido") @Max(value = 12, message = "Mes inválido")
    private Integer mesInicio;

    @NotNull(message = "El día de inicio es obligatorio")
    @Min(value = 1, message = "Día inválido") @Max(value = 31, message = "Día inválido")
    private Integer diaInicio;

    @NotNull(message = "El mes de fin es obligatorio")
    @Min(value = 1, message = "Mes inválido") @Max(value = 12, message = "Mes inválido")
    private Integer mesFin;

    @NotNull(message = "El día de fin es obligatorio")
    @Min(value = 1, message = "Día inválido") @Max(value = 31, message = "Día inválido")
    private Integer diaFin;

    @Size(max = 500, message = "La URL de imagen no debe superar 500 caracteres")
    private String imagenUrl;

    private Boolean activa;

    @Size(max = 6, message = "Máximo 6 elementos destacados")
    private List<@NotBlank(message = "El elemento no puede estar vacío") @Size(max = 120, message = "Cada elemento admite 120 caracteres") String> items;
}
