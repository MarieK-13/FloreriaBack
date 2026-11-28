package com.sistema.FloreriaBack.service.impl;

import lombok.RequiredArgsConstructor;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.sistema.FloreriaBack.dto.request.FechaImportanteRequestDTO;
import com.sistema.FloreriaBack.dto.response.FechaImportanteResponseDTO;
import com.sistema.FloreriaBack.exception.BusinessRuleException;
import com.sistema.FloreriaBack.exception.ResourceNotFoundException;
import com.sistema.FloreriaBack.mapper.FechaImportanteMapper;
import com.sistema.FloreriaBack.model.FechaImportante;
import com.sistema.FloreriaBack.model.Usuario;
import com.sistema.FloreriaBack.repository.FechaImportanteRepository;
import com.sistema.FloreriaBack.repository.UsuarioRepository;
import com.sistema.FloreriaBack.service.FechaImportanteService;

import java.util.List;
import java.util.Set;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class FechaImportanteServiceImpl implements FechaImportanteService {
    private static final Set<Integer> DIAS_PERMITIDOS = Set.of(1, 3, 7);
    private static final String NO_ENCONTRADA = "Fecha importante no encontrada o no pertenece al usuario";

    private final FechaImportanteRepository fechaImportanteRepository;
    private final UsuarioRepository usuarioRepository;
    private final FechaImportanteMapper fechaImportanteMapper;

    @Override
    @Transactional(readOnly = true)
    public List<FechaImportanteResponseDTO> listarMisFechas() {
        Usuario usuario = obtenerUsuarioAutenticado();
        return fechaImportanteRepository.findByUsuarioIdOrderByFechaAsc(usuario.getId())
                .stream()
                .map(fechaImportanteMapper::toResponseDTO)
                .toList();
    }

    @Override
    @Transactional
    public FechaImportanteResponseDTO crearFecha(FechaImportanteRequestDTO request) {
        validarDiasAnticipacion(request.getDiasAnticipacion());
        Usuario usuario = obtenerUsuarioAutenticado();
        FechaImportante nuevaFecha = fechaImportanteMapper.toEntity(request, usuario);
        FechaImportante guardada = fechaImportanteRepository.save(nuevaFecha);
        return fechaImportanteMapper.toResponseDTO(guardada);
    }

    @Override
    @Transactional
    public FechaImportanteResponseDTO actualizarFecha(UUID id, FechaImportanteRequestDTO request) {
        validarDiasAnticipacion(request.getDiasAnticipacion());
        Usuario usuario = obtenerUsuarioAutenticado();
        FechaImportante fechaExistente = fechaImportanteRepository.findByIdAndUsuarioId(id, usuario.getId())
                .orElseThrow(() -> new ResourceNotFoundException(NO_ENCONTRADA));

        fechaImportanteMapper.updateEntityFromRequest(fechaExistente, request);
        FechaImportante actualizada = fechaImportanteRepository.save(fechaExistente);
        return fechaImportanteMapper.toResponseDTO(actualizada);
    }

    @Override
    @Transactional
    public FechaImportanteResponseDTO actualizarDiasAnticipacion(UUID id, Integer diasAnticipacion) {
        if (diasAnticipacion == null) {
            throw new BusinessRuleException("Debe indicar los días de anticipación (1, 3 o 7)");
        }
        validarDiasAnticipacion(diasAnticipacion);
        Usuario usuario = obtenerUsuarioAutenticado();
        FechaImportante fechaExistente = fechaImportanteRepository.findByIdAndUsuarioId(id, usuario.getId())
                .orElseThrow(() -> new ResourceNotFoundException(NO_ENCONTRADA));

        fechaExistente.setDiasAnticipacion(diasAnticipacion);
        FechaImportante actualizada = fechaImportanteRepository.save(fechaExistente);
        return fechaImportanteMapper.toResponseDTO(actualizada);
    }

    @Override
    @Transactional
    public void eliminarFecha(UUID id) {
        Usuario usuario = obtenerUsuarioAutenticado();
        FechaImportante fechaExistente = fechaImportanteRepository.findByIdAndUsuarioId(id, usuario.getId())
                .orElseThrow(() -> new ResourceNotFoundException(NO_ENCONTRADA));

        fechaImportanteRepository.delete(fechaExistente);
    }

    private void validarDiasAnticipacion(Integer dias) {
        if (dias != null && !DIAS_PERMITIDOS.contains(dias)) {
            throw new BusinessRuleException("Los días de anticipación solo pueden ser 1, 3 o 7");
        }
    }

    private Usuario obtenerUsuarioAutenticado() {
        String email = SecurityContextHolder.getContext().getAuthentication().getName();
        return usuarioRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new ResourceNotFoundException("Usuario autenticado no encontrado: " + email));
    }
}