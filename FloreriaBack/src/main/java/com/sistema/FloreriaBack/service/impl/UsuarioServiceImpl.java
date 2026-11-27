package com.sistema.FloreriaBack.service.impl;

import com.sistema.FloreriaBack.dto.request.UsuarioRequestDTO;
import com.sistema.FloreriaBack.dto.request.UsuarioUpdateRequestDTO;
import com.sistema.FloreriaBack.dto.response.UsuarioResponseDTO;
import com.sistema.FloreriaBack.exception.BusinessRuleException;
import com.sistema.FloreriaBack.exception.ResourceNotFoundException;
import com.sistema.FloreriaBack.mapper.UsuarioMapper;
import com.sistema.FloreriaBack.model.Usuario;
import com.sistema.FloreriaBack.model.enums.RolUsuario;
import com.sistema.FloreriaBack.repository.UsuarioRepository;
import com.sistema.FloreriaBack.service.UsuarioService;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

import static com.sistema.FloreriaBack.util.DatosPersonales.normalizarEmail;

@Service
public class UsuarioServiceImpl implements UsuarioService {

    private final UsuarioRepository repository;
    private final UsuarioMapper mapper;
    private final PasswordEncoder passwordEncoder;

    public UsuarioServiceImpl(UsuarioRepository repository, UsuarioMapper mapper, PasswordEncoder passwordEncoder) {
        this.repository = repository;
        this.mapper = mapper;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    @Transactional
    public UsuarioResponseDTO registrar(UsuarioRequestDTO dto) {
        String emailNormalizado = normalizarEmail(dto.getEmail());
        if (repository.existsByEmailIgnoreCase(emailNormalizado)) {
            throw new BusinessRuleException("Ya existe un usuario con ese email");
        }
        Usuario usuario = mapper.toEntity(dto);
        usuario.setEmail(emailNormalizado);
        usuario.setContrasena(passwordEncoder.encode(dto.getContrasena()));
        Usuario guardado = repository.save(usuario);
        return mapper.toResponseDTO(guardado);
    }

    @Override
    @Transactional(readOnly = true)
    public List<UsuarioResponseDTO> listar() {
        return repository.findAll().stream()
                .map(mapper::toResponseDTO)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public UsuarioResponseDTO buscarPorId(UUID id) {
        Usuario usuario = repository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Usuario no encontrado: " + id));
        return mapper.toResponseDTO(usuario);
    }

    @Override
    @Transactional
    public UsuarioResponseDTO actualizar(UUID id, UsuarioUpdateRequestDTO dto, UUID idUsuarioActual) {
        Usuario usuario = buscarEntidad(id);
        String emailNormalizado = normalizarEmail(dto.getEmail());

        if (repository.existsByEmailIgnoreCaseAndIdNot(emailNormalizado, id)) {
            throw new BusinessRuleException("Ya existe un usuario con ese email");
        }
        if (id.equals(idUsuarioActual) && dto.getRol() != RolUsuario.ADMINISTRADOR) {
            throw new BusinessRuleException("No puede quitarse su propio rol de administrador");
        }

        mapper.actualizarEntidad(usuario, dto);
        usuario.setEmail(emailNormalizado);

        if (dto.getContrasena() != null && !dto.getContrasena().isBlank()) {
            usuario.setContrasena(passwordEncoder.encode(dto.getContrasena()));
        }

        return mapper.toResponseDTO(repository.save(usuario));
    }

    @Override
    @Transactional
    public UsuarioResponseDTO cambiarEstado(UUID id, boolean activo, UUID idUsuarioActual) {
        Usuario usuario = buscarEntidad(id);

        if (!activo && id.equals(idUsuarioActual)) {
            throw new BusinessRuleException("No puede desactivar su propia cuenta");
        }

        usuario.setActivo(activo);
        return mapper.toResponseDTO(repository.save(usuario));
    }

    private Usuario buscarEntidad(UUID id) {
        return repository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Usuario no encontrado: " + id));
    }
}
