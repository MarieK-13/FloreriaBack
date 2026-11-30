package com.sistema.FloreriaBack.mapper;

import com.sistema.FloreriaBack.dto.request.OcasionRequestDTO;
import com.sistema.FloreriaBack.dto.response.OcasionResponseDTO;
import com.sistema.FloreriaBack.model.Ocasion;
import org.springframework.stereotype.Component;

@Component
public class OcasionMapper {
    public Ocasion toEntity(OcasionRequestDTO dto) {
        Ocasion ocasion = new Ocasion();
        actualizarEntidad(ocasion, dto);
        return ocasion;
    }

    public void actualizarEntidad(Ocasion ocasion, OcasionRequestDTO dto) {
        ocasion.setNombre(dto.getNombre().trim());
        ocasion.setImagenUrl(textoOpcional(dto.getImagenUrl()));
        ocasion.setDetalle(textoOpcional(dto.getDetalle()));
    }

    public OcasionResponseDTO toResponseDTO(Ocasion ocasion) {
        return new OcasionResponseDTO(ocasion.getId(), ocasion.getNombre(), ocasion.getImagenUrl(), ocasion.getDetalle());
    }

    private static String textoOpcional(String texto) {
        return texto == null || texto.isBlank() ? null : texto.trim();
    }
}
