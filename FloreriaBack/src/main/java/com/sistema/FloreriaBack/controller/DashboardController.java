package com.sistema.FloreriaBack.controller;

import com.sistema.FloreriaBack.dto.response.DashboardFinancieroDTO;
import com.sistema.FloreriaBack.dto.response.DashboardOperativoDTO;
import com.sistema.FloreriaBack.service.DashboardService;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/dashboard")
public class DashboardController {

    private final DashboardService service;

    public DashboardController(DashboardService service) {
        this.service = service;
    }

    @GetMapping("/operativo")
    @PreAuthorize("hasAnyRole('ADMINISTRADOR', 'OPERARIO')")
    public DashboardOperativoDTO operativo() {
        return service.operativo();
    }

    @GetMapping("/financiero")
    @PreAuthorize("hasRole('ADMINISTRADOR')")
    public DashboardFinancieroDTO financiero() {
        return service.financiero();
    }
}
