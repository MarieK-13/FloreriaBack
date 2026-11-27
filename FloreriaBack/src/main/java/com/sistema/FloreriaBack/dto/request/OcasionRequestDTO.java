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
}
