package com.sistema.FloreriaBack.controller;

import com.sistema.FloreriaBack.dto.response.FirmaSubidaDTO;
import com.sistema.FloreriaBack.service.ImagenService;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/imagenes")
public class ImagenController {
    private final ImagenService service;

    public ImagenController(ImagenService service) {
        this.service = service;
    }

    @PostMapping("/firma")
    public FirmaSubidaDTO firmarSubida() {
        return service.firmarSubida();
    }
}
