package com.sistema.FloreriaBack.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

@Data
@Builder
@AllArgsConstructor
public class CampanaResponseDTO {
    private UUID id;
    private String nombre;
    private String descripcion;
    private LocalDate fechaInicio;
    private LocalDate fechaFin;
    private Integer descuentoPorcentaje;
    private Boolean activa;
    private String imagenUrl;
    private List<UUID> productoIds;
}
