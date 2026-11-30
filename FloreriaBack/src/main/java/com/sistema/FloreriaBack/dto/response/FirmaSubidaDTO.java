package com.sistema.FloreriaBack.dto.response;

public record FirmaSubidaDTO(
        String cloudName,
        String apiKey,
        long timestamp,
        String folder,
        String allowedFormats,
        String signature
) {
}
