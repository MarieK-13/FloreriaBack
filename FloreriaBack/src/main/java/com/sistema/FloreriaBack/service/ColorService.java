package com.sistema.FloreriaBack.service;

import com.sistema.FloreriaBack.dto.request.ColorRequestDTO;
import com.sistema.FloreriaBack.dto.response.ColorResponseDTO;

import java.util.List;
import java.util.UUID;

public interface ColorService {
    ColorResponseDTO registrar(ColorRequestDTO dto);
    List<ColorResponseDTO> listar();
    ColorResponseDTO buscarPorId(UUID id);
    ColorResponseDTO actualizar(UUID id, ColorRequestDTO dto);
    void eliminar(UUID id);
}
