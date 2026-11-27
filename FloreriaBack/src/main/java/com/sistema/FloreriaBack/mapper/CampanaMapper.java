package com.sistema.FloreriaBack.mapper;

import com.sistema.FloreriaBack.dto.request.CampanaRequestDTO;
import com.sistema.FloreriaBack.dto.response.CampanaResponseDTO;
import com.sistema.FloreriaBack.model.Campana;
import com.sistema.FloreriaBack.model.Producto;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.UUID;

@Component
public class CampanaMapper {

    public Campana toEntity(CampanaRequestDTO dto) {
        return Campana.builder()
                .nombre(dto.getNombre().trim())
                .descripcion(dto.getDescripcion())
                .fechaInicio(dto.getFechaInicio())
                .fechaFin(dto.getFechaFin())
                .descuentoPorcentaje(dto.getDescuentoPorcentaje())
                .activa(dto.getActiva() != null ? dto.getActiva() : true)
                .imagenUrl(dto.getImagenUrl())
                .build();
    }

    public CampanaResponseDTO toResponseDTO(Campana c) {
        List<UUID> productoIds = c.getProductos() == null
                ? List.of()
                : c.getProductos().stream().map(Producto::getId).toList();

        return CampanaResponseDTO.builder()
                .id(c.getId())
                .nombre(c.getNombre())
                .descripcion(c.getDescripcion())
                .fechaInicio(c.getFechaInicio())
                .fechaFin(c.getFechaFin())
                .descuentoPorcentaje(c.getDescuentoPorcentaje())
                .activa(c.getActiva())
                .imagenUrl(c.getImagenUrl())
                .productoIds(productoIds)
                .build();
    }
}
