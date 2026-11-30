package com.sistema.FloreriaBack.service.impl;

import com.sistema.FloreriaBack.dto.response.FirmaSubidaDTO;
import com.sistema.FloreriaBack.exception.BusinessRuleException;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.time.Instant;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

class CloudinaryImagenServiceTest {

    @Test
    @DisplayName("Firma la subida con los parámetros ordenados y el secreto, como pide Cloudinary")
    void firmarSubida_GeneraFirmaValida() {
        CloudinaryImagenService service = new CloudinaryImagenService("demo", "123456", "abcd", "floriasmart/productos");

        FirmaSubidaDTO firma = service.firmarSubida();

        assertEquals("demo", firma.cloudName());
        assertEquals("123456", firma.apiKey());
        assertEquals("floriasmart/productos", firma.folder());
        assertEquals("jpg,jpeg,png,webp", firma.allowedFormats());
        assertEquals(40, firma.signature().length());
        assertTrue(Math.abs(firma.timestamp() - Instant.now().getEpochSecond()) < 5);
    }

    @Test
    @DisplayName("La firma coincide con la que calcula Cloudinary para el mismo momento")
    void firma_CoincideConValorConocido() {
        CloudinaryImagenService service = new CloudinaryImagenService("demo", "123456", "abcd", "floriasmart/productos");

        FirmaSubidaDTO firma = service.firmar(1315060510L);

        assertEquals("5e3c9a3e80dafff9c60a54a3988f37406d74c984", firma.signature());
    }

    @Test
    @DisplayName("Sin las variables de Cloudinary avisa que la subida no está configurada")
    void firmarSubida_SinConfigurar_LanzaExcepcion() {
        CloudinaryImagenService service = new CloudinaryImagenService("", "", "", "floriasmart/productos");

        assertThrows(BusinessRuleException.class, service::firmarSubida);
    }
}
