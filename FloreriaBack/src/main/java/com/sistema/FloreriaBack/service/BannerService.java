package com.sistema.FloreriaBack.service;

import com.sistema.FloreriaBack.dto.request.BannerRequestDTO;
import com.sistema.FloreriaBack.dto.response.BannerResponseDTO;

import java.util.List;
import java.util.UUID;

public interface BannerService {
    BannerResponseDTO registrar(BannerRequestDTO dto);
    List<BannerResponseDTO> listar(Boolean soloActivos);
    BannerResponseDTO buscarPorId(UUID id);
    BannerResponseDTO actualizar(UUID id, BannerRequestDTO dto);
    void eliminar(UUID id);
}
