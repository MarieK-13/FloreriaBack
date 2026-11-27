package com.sistema.FloreriaBack.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class ColorRequestDTO {
    @NotBlank(message = "El nombre del color es obligatorio")
    @Size(max = 60, message = "El nombre del color no debe superar 60 caracteres")
    private String nombre;

    @Pattern(regexp = "^#[0-9A-Fa-f]{6}$", message = "El código hex debe tener formato #RRGGBB")
    private String hex;
}
