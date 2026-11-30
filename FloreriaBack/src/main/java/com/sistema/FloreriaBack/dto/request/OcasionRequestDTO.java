package com.sistema.FloreriaBack.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class OcasionRequestDTO {
    @NotBlank(message = "El nombre de la ocasión es obligatorio")
    @Size(max = 60, message = "El nombre de la ocasión no debe superar 60 caracteres")
    private String nombre;

    @Size(max = 500, message = "La URL de la imagen no debe superar 500 caracteres")
    private String imagenUrl;

    @Size(max = 40, message = "El detalle no debe superar 40 caracteres")
    private String detalle;

    public OcasionRequestDTO(String nombre) {
        this(nombre, null, null);
    }
}
