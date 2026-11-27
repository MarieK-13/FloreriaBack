package com.sistema.FloreriaBack.service.impl;

import com.sistema.FloreriaBack.dto.request.OcasionRequestDTO;
import com.sistema.FloreriaBack.dto.response.OcasionResponseDTO;
import com.sistema.FloreriaBack.exception.BusinessRuleException;
import com.sistema.FloreriaBack.exception.ResourceNotFoundException;
import com.sistema.FloreriaBack.mapper.OcasionMapper;
import com.sistema.FloreriaBack.model.Ocasion;
import com.sistema.FloreriaBack.repository.OcasionRepository;
import com.sistema.FloreriaBack.repository.ProductoRepository;
import com.sistema.FloreriaBack.service.OcasionService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Service
public class OcasionServiceImpl implements OcasionService {

    private final OcasionRepository repository;
    private final ProductoRepository productoRepository;
    private final OcasionMapper mapper;

    public OcasionServiceImpl(OcasionRepository repository,
                              ProductoRepository productoRepository,
                              OcasionMapper mapper) {
        this.repository = repository;
        this.productoRepository = productoRepository;
        this.mapper = mapper;
    }

    @Override
    @Transactional
    public OcasionResponseDTO registrar(OcasionRequestDTO dto) {
        String nombre = dto.getNombre().trim();
        if (repository.existsByNombreIgnoreCase(nombre)) {
            throw new BusinessRuleException("Ya existe una ocasión con ese nombre");
        }
        return mapper.toResponseDTO(repository.save(mapper.toEntity(dto)));
    }

    @Override
    @Transactional(readOnly = true)
    public List<OcasionResponseDTO> listar() {
        return repository.findAll().stream()
                .map(mapper::toResponseDTO)
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public OcasionResponseDTO buscarPorId(UUID id) {
        Ocasion ocasion = repository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Ocasión no encontrada: " + id));
        return mapper.toResponseDTO(ocasion);
    }

    @Override
    @Transactional
    public OcasionResponseDTO actualizar(UUID id, OcasionRequestDTO dto) {
        Ocasion ocasion = repository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Ocasión no encontrada: " + id));
        String nombre = dto.getNombre().trim();
        if (repository.existsByNombreIgnoreCaseAndIdNot(nombre, id)) {
            throw new BusinessRuleException("Ya existe una ocasión con ese nombre");
        }
        mapper.actualizarEntidad(ocasion, dto);
        return mapper.toResponseDTO(repository.save(ocasion));
    }

    @Override
    @Transactional
    public void eliminar(UUID id) {
        Ocasion ocasion = repository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Ocasión no encontrada: " + id));
        if (productoRepository.existeProductoConOcasion(ocasion.getNombre())) {
            throw new BusinessRuleException("No se puede eliminar la ocasión porque tiene productos asociados");
        }
        repository.deleteById(id);
    }
}
