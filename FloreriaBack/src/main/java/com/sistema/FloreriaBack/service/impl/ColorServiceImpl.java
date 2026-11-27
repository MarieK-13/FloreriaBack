package com.sistema.FloreriaBack.service.impl;

import com.sistema.FloreriaBack.dto.request.ColorRequestDTO;
import com.sistema.FloreriaBack.dto.response.ColorResponseDTO;
import com.sistema.FloreriaBack.exception.BusinessRuleException;
import com.sistema.FloreriaBack.exception.ResourceNotFoundException;
import com.sistema.FloreriaBack.mapper.ColorMapper;
import com.sistema.FloreriaBack.model.Color;
import com.sistema.FloreriaBack.repository.ColorRepository;
import com.sistema.FloreriaBack.repository.ProductoRepository;
import com.sistema.FloreriaBack.service.ColorService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Service
public class ColorServiceImpl implements ColorService {

    private final ColorRepository repository;
    private final ProductoRepository productoRepository;
    private final ColorMapper mapper;

    public ColorServiceImpl(ColorRepository repository,
                            ProductoRepository productoRepository,
                            ColorMapper mapper) {
        this.repository = repository;
        this.productoRepository = productoRepository;
        this.mapper = mapper;
    }

    @Override
    @Transactional
    public ColorResponseDTO registrar(ColorRequestDTO dto) {
        String nombre = dto.getNombre().trim();
        if (repository.existsByNombreIgnoreCase(nombre)) {
            throw new BusinessRuleException("Ya existe un color con ese nombre");
        }
        return mapper.toResponseDTO(repository.save(mapper.toEntity(dto)));
    }

    @Override
    @Transactional(readOnly = true)
    public List<ColorResponseDTO> listar() {
        return repository.findAll().stream()
                .map(mapper::toResponseDTO)
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public ColorResponseDTO buscarPorId(UUID id) {
        Color color = repository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Color no encontrado: " + id));
        return mapper.toResponseDTO(color);
    }

    @Override
    @Transactional
    public ColorResponseDTO actualizar(UUID id, ColorRequestDTO dto) {
        Color color = repository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Color no encontrado: " + id));
        String nombre = dto.getNombre().trim();
        if (repository.existsByNombreIgnoreCaseAndIdNot(nombre, id)) {
            throw new BusinessRuleException("Ya existe un color con ese nombre");
        }
        mapper.actualizarEntidad(color, dto);
        return mapper.toResponseDTO(repository.save(color));
    }

    @Override
    @Transactional
    public void eliminar(UUID id) {
        Color color = repository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Color no encontrado: " + id));
        if (productoRepository.existsByColorIgnoreCase(color.getNombre())) {
            throw new BusinessRuleException("No se puede eliminar el color porque tiene productos asociados");
        }
        repository.deleteById(id);
    }
}
