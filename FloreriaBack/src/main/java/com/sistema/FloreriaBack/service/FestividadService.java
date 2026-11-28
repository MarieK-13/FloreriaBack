package com.sistema.FloreriaBack.service;

import com.sistema.FloreriaBack.dto.request.FestividadRequestDTO;
import com.sistema.FloreriaBack.dto.response.FestividadResponseDTO;

import java.util.List;
import java.util.UUID;

public interface FestividadService {
    List<FestividadResponseDTO> listar();

    List<FestividadResponseDTO> proximas(int limite);

    FestividadResponseDTO crear(FestividadRequestDTO dto);

    FestividadResponseDTO actualizar(UUID id, FestividadRequestDTO dto);

    void eliminar(UUID id);
}
