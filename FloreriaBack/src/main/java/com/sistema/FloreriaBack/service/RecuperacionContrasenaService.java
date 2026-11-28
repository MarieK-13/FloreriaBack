package com.sistema.FloreriaBack.service;

import com.sistema.FloreriaBack.dto.request.RestablecerContrasenaRequestDTO;

public interface RecuperacionContrasenaService {
    void solicitarCodigo(String email);

    void restablecer(RestablecerContrasenaRequestDTO dto);
}
