package com.sistema.FloreriaBack.mapper;

import com.sistema.FloreriaBack.dto.request.ColorRequestDTO;
import com.sistema.FloreriaBack.dto.response.ColorResponseDTO;
import com.sistema.FloreriaBack.model.Color;
import org.springframework.stereotype.Component;

@Component
public class ColorMapper {

    public Color toEntity(ColorRequestDTO dto) {
        return Color.builder()
                .nombre(dto.getNombre().trim())
                .hex(dto.getHex() != null ? dto.getHex().trim().toUpperCase() : null)
                .build();
    }

    public void actualizarEntidad(Color color, ColorRequestDTO dto) {
        color.setNombre(dto.getNombre().trim());
        color.setHex(dto.getHex() != null ? dto.getHex().trim().toUpperCase() : null);
    }

    public ColorResponseDTO toResponseDTO(Color color) {
        return new ColorResponseDTO(color.getId(), color.getNombre(), color.getHex());
    }
}
