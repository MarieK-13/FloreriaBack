package com.sistema.FloreriaBack.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;

import java.util.UUID;

@Data
@Builder
@AllArgsConstructor
public class BannerResponseDTO {
    private UUID id;
    private String titulo;
    private String subtitulo;
    private String imagenUrl;
    private String enlace;
    private Integer orden;
    private Boolean activo;
    private Boolean mostrarTexto;
}
