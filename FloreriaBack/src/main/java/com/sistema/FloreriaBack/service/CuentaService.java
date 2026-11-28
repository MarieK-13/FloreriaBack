package com.sistema.FloreriaBack.service;

import com.sistema.FloreriaBack.dto.request.CambioContrasenaRequestDTO;
import com.sistema.FloreriaBack.dto.request.CambioEmailRequestDTO;
import com.sistema.FloreriaBack.dto.request.EliminarCuentaRequestDTO;
import com.sistema.FloreriaBack.dto.request.PerfilUpdateRequestDTO;
import com.sistema.FloreriaBack.dto.response.AuthResponseDTO;
import com.sistema.FloreriaBack.dto.response.UsuarioResponseDTO;

import java.util.UUID;

public interface CuentaService {
    UsuarioResponseDTO obtener(UUID idUsuario);

    UsuarioResponseDTO actualizarPerfil(UUID idUsuario, PerfilUpdateRequestDTO dto);

    void cambiarContrasena(UUID idUsuario, CambioContrasenaRequestDTO dto);

    AuthResponseDTO cambiarEmail(UUID idUsuario, CambioEmailRequestDTO dto);

    void eliminarCuenta(UUID idUsuario, EliminarCuentaRequestDTO dto);
}
