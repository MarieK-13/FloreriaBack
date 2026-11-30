package com.sistema.FloreriaBack.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class BannerRequestDTO {
    @NotBlank(message = "El título del banner es obligatorio")
    @Size(max = 120, message = "El título no debe superar 120 caracteres")
    private String titulo;

    @Size(max = 250, message = "El subtítulo no debe superar 250 caracteres")
    private String subtitulo;

    @NotBlank(message = "La imagen del banner es obligatoria")
    @Size(max = 500, message = "La URL de imagen no debe superar 500 caracteres")
    private String imagenUrl;

    @Size(max = 250, message = "El enlace no debe superar 250 caracteres")
    private String enlace;

    private Integer orden;
    private Boolean activo;
    private Boolean mostrarTexto;

    public BannerRequestDTO(String titulo, String subtitulo, String imagenUrl, String enlace, Integer orden, Boolean activo) {
        this(titulo, subtitulo, imagenUrl, enlace, orden, activo, null);
    }
}
