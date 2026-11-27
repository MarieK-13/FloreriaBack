package com.sistema.FloreriaBack.service;

import com.sistema.FloreriaBack.dto.request.CampanaRequestDTO;
import com.sistema.FloreriaBack.dto.response.CampanaResponseDTO;

import java.util.List;
import java.util.UUID;

public interface CampanaService {
    CampanaResponseDTO crear(CampanaRequestDTO dto);
    List<CampanaResponseDTO> listar(Boolean soloActivas);
    CampanaResponseDTO buscarPorId(UUID id);
    CampanaResponseDTO actualizar(UUID id, CampanaRequestDTO dto);
    void eliminar(UUID id);
}
