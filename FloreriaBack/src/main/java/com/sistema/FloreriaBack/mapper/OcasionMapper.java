package com.sistema.FloreriaBack.mapper;

import com.sistema.FloreriaBack.dto.request.OcasionRequestDTO;
import com.sistema.FloreriaBack.dto.response.OcasionResponseDTO;
import com.sistema.FloreriaBack.model.Ocasion;
import org.springframework.stereotype.Component;

@Component
public class OcasionMapper {

    public Ocasion toEntity(OcasionRequestDTO dto) {
        return Ocasion.builder()
                .nombre(dto.getNombre().trim())
                .build();
    }

    public void actualizarEntidad(Ocasion ocasion, OcasionRequestDTO dto) {
        ocasion.setNombre(dto.getNombre().trim());
    }

    public OcasionResponseDTO toResponseDTO(Ocasion ocasion) {
        return new OcasionResponseDTO(ocasion.getId(), ocasion.getNombre());
    }
}
