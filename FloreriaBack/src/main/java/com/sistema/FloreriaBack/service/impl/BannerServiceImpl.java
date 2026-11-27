package com.sistema.FloreriaBack.service.impl;

import com.sistema.FloreriaBack.dto.request.BannerRequestDTO;
import com.sistema.FloreriaBack.dto.response.BannerResponseDTO;
import com.sistema.FloreriaBack.exception.ResourceNotFoundException;
import com.sistema.FloreriaBack.mapper.BannerMapper;
import com.sistema.FloreriaBack.model.Banner;
import com.sistema.FloreriaBack.repository.BannerRepository;
import com.sistema.FloreriaBack.service.BannerService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Service
public class BannerServiceImpl implements BannerService {

    private final BannerRepository repository;
    private final BannerMapper mapper;

    public BannerServiceImpl(BannerRepository repository, BannerMapper mapper) {
        this.repository = repository;
        this.mapper = mapper;
    }

    @Override
    @Transactional
    public BannerResponseDTO registrar(BannerRequestDTO dto) {
        Banner guardado = repository.save(mapper.toEntity(dto));
        return mapper.toResponseDTO(guardado);
    }

    @Override
    @Transactional(readOnly = true)
    public List<BannerResponseDTO> listar(Boolean soloActivos) {
        List<Banner> lista = Boolean.TRUE.equals(soloActivos)
                ? repository.findByActivoTrueOrderByOrdenAsc()
                : repository.findAllByOrderByOrdenAsc();
        return lista.stream().map(mapper::toResponseDTO).toList();
    }

    @Override
    @Transactional(readOnly = true)
    public BannerResponseDTO buscarPorId(UUID id) {
        Banner banner = repository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Banner no encontrado: " + id));
        return mapper.toResponseDTO(banner);
    }

    @Override
    @Transactional
    public BannerResponseDTO actualizar(UUID id, BannerRequestDTO dto) {
        Banner banner = repository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Banner no encontrado: " + id));
        mapper.actualizarEntidad(banner, dto);
        return mapper.toResponseDTO(repository.save(banner));
    }

    @Override
    @Transactional
    public void eliminar(UUID id) {
        if (!repository.existsById(id)) {
            throw new ResourceNotFoundException("Banner no encontrado: " + id);
        }
        repository.deleteById(id);
    }
}
