package com.sistema.FloreriaBack.service.impl;

import com.sistema.FloreriaBack.dto.request.CampanaRequestDTO;
import com.sistema.FloreriaBack.dto.response.CampanaResponseDTO;
import com.sistema.FloreriaBack.exception.BusinessRuleException;
import com.sistema.FloreriaBack.exception.ResourceNotFoundException;
import com.sistema.FloreriaBack.mapper.CampanaMapper;
import com.sistema.FloreriaBack.model.Campana;
import com.sistema.FloreriaBack.model.Producto;
import com.sistema.FloreriaBack.repository.CampanaRepository;
import com.sistema.FloreriaBack.repository.ProductoRepository;
import com.sistema.FloreriaBack.service.CampanaService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
public class CampanaServiceImpl implements CampanaService {

    private final CampanaRepository campanaRepository;
    private final ProductoRepository productoRepository;
    private final CampanaMapper mapper;

    public CampanaServiceImpl(CampanaRepository campanaRepository,
                              ProductoRepository productoRepository,
                              CampanaMapper mapper) {
        this.campanaRepository = campanaRepository;
        this.productoRepository = productoRepository;
        this.mapper = mapper;
    }

    @Override
    @Transactional
    public CampanaResponseDTO crear(CampanaRequestDTO dto) {
        validarFechas(dto.getFechaInicio(), dto.getFechaFin());
        if (campanaRepository.existsByNombreIgnoreCase(dto.getNombre().trim())) {
            throw new BusinessRuleException("Ya existe una campaña con ese nombre");
        }

        Campana campana = mapper.toEntity(dto);
        campana.setProductos(resolverProductos(dto.getProductoIds()));
        return mapper.toResponseDTO(campanaRepository.save(campana));
    }

    @Override
    @Transactional(readOnly = true)
    public List<CampanaResponseDTO> listar(Boolean soloActivas) {
        List<Campana> campanas = Boolean.TRUE.equals(soloActivas)
                ? campanaRepository.buscarActivas(LocalDate.now())
                : campanaRepository.listarConProductos();
        return campanas.stream().map(mapper::toResponseDTO).toList();
    }

    @Override
    @Transactional(readOnly = true)
    public CampanaResponseDTO buscarPorId(UUID id) {
        Campana campana = campanaRepository.buscarConProductosPorId(id)
                .orElseThrow(() -> new ResourceNotFoundException("Campaña no encontrada: " + id));
        return mapper.toResponseDTO(campana);
    }

    @Override
    @Transactional
    public CampanaResponseDTO actualizar(UUID id, CampanaRequestDTO dto) {
        Campana campana = campanaRepository.buscarConProductosPorId(id)
                .orElseThrow(() -> new ResourceNotFoundException("Campaña no encontrada: " + id));
        validarFechas(dto.getFechaInicio(), dto.getFechaFin());
        if (campanaRepository.existsByNombreIgnoreCaseAndIdNot(dto.getNombre().trim(), id)) {
            throw new BusinessRuleException("Ya existe una campaña con ese nombre");
        }

        campana.setNombre(dto.getNombre().trim());
        campana.setDescripcion(dto.getDescripcion());
        campana.setFechaInicio(dto.getFechaInicio());
        campana.setFechaFin(dto.getFechaFin());
        campana.setDescuentoPorcentaje(dto.getDescuentoPorcentaje());
        if (dto.getActiva() != null) {
            campana.setActiva(dto.getActiva());
        }
        campana.setImagenUrl(dto.getImagenUrl());
        campana.setProductos(resolverProductos(dto.getProductoIds()));

        return mapper.toResponseDTO(campanaRepository.save(campana));
    }

    @Override
    @Transactional
    public void eliminar(UUID id) {
        if (!campanaRepository.existsById(id)) {
            throw new ResourceNotFoundException("Campaña no encontrada: " + id);
        }
        campanaRepository.deleteById(id);
    }

    private void validarFechas(LocalDate inicio, LocalDate fin) {
        if (inicio != null && fin != null && fin.isBefore(inicio)) {
            throw new BusinessRuleException("La fecha de fin no puede ser anterior a la fecha de inicio");
        }
    }

    private Set<Producto> resolverProductos(List<UUID> productoIds) {
        if (productoIds == null || productoIds.isEmpty()) {
            return new HashSet<>();
        }
        Set<UUID> idsUnicos = new HashSet<>(productoIds);
        List<Producto> encontrados = productoRepository.findAllById(idsUnicos);
        if (encontrados.size() != idsUnicos.size()) {
            Set<UUID> encontradosIds = encontrados.stream().map(Producto::getId).collect(Collectors.toSet());
            UUID faltante = idsUnicos.stream().filter(id -> !encontradosIds.contains(id)).findFirst().orElse(null);
            throw new ResourceNotFoundException("Producto no encontrado: " + faltante);
        }
        return new HashSet<>(encontrados);
    }
}
