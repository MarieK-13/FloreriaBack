package com.sistema.FloreriaBack.service;

import com.sistema.FloreriaBack.dto.request.OcasionRequestDTO;
import com.sistema.FloreriaBack.dto.response.OcasionResponseDTO;

import java.util.List;
import java.util.UUID;

public interface OcasionService {
    OcasionResponseDTO registrar(OcasionRequestDTO dto);
    List<OcasionResponseDTO> listar();
    OcasionResponseDTO buscarPorId(UUID id);
    OcasionResponseDTO actualizar(UUID id, OcasionRequestDTO dto);
    void eliminar(UUID id);
}
