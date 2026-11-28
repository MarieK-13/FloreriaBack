package com.sistema.FloreriaBack.dto.response;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

public record FestividadResponseDTO(
        UUID id,
        String nombre,
        String ocasion,
        String descripcion,
        int mesInicio,
        int diaInicio,
        int mesFin,
        int diaFin,
        String imagenUrl,
        boolean activa,
        List<String> items,
        LocalDate proximaFechaInicio,
        LocalDate proximaFechaFin,
        long diasRestantes,
        boolean enCurso) {
}
