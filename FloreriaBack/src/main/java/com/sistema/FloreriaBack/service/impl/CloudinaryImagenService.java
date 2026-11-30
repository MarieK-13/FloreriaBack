package com.sistema.FloreriaBack.service.impl;

import com.sistema.FloreriaBack.dto.response.FirmaSubidaDTO;
import com.sistema.FloreriaBack.exception.BusinessRuleException;
import com.sistema.FloreriaBack.service.ImagenService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Instant;
import java.util.HexFormat;

@Service
public class CloudinaryImagenService implements ImagenService {

    static final String FORMATOS_PERMITIDOS = "jpg,jpeg,png,webp";

    private final String cloudName;
    private final String apiKey;
    private final String apiSecret;
    private final String carpeta;

    public CloudinaryImagenService(@Value("${app.cloudinary.cloud-name:}") String cloudName,
                                   @Value("${app.cloudinary.api-key:}") String apiKey,
                                   @Value("${app.cloudinary.api-secret:}") String apiSecret,
                                   @Value("${app.cloudinary.carpeta:floriasmart/productos}") String carpeta) {
        this.cloudName = cloudName;
        this.apiKey = apiKey;
        this.apiSecret = apiSecret;
        this.carpeta = carpeta;
    }

    @Override
    public FirmaSubidaDTO firmarSubida() {
        return firmar(Instant.now().getEpochSecond());
    }

    FirmaSubidaDTO firmar(long timestamp) {
        if (cloudName.isBlank() || apiKey.isBlank() || apiSecret.isBlank()) {
            throw new BusinessRuleException("La subida de imágenes no está configurada: faltan las variables "
                    + "CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY y CLOUDINARY_API_SECRET");
        }
        // Cloudinary firma los parámetros ordenados alfabéticamente y seguidos del secreto (SHA-1)
        String parametros = "allowed_formats=" + FORMATOS_PERMITIDOS + "&folder=" + carpeta + "&timestamp=" + timestamp;
        return new FirmaSubidaDTO(cloudName, apiKey, timestamp, carpeta, FORMATOS_PERMITIDOS, sha1(parametros + apiSecret));
    }

    private static String sha1(String texto) {
        try {
            byte[] hash = MessageDigest.getInstance("SHA-1").digest(texto.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(hash);
        } catch (NoSuchAlgorithmException ex) {
            throw new IllegalStateException("SHA-1 no está disponible", ex);
        }
    }
}
