package com.sistema.FloreriaBack.service;

import com.sistema.FloreriaBack.dto.response.DashboardFinancieroDTO;
import com.sistema.FloreriaBack.dto.response.DashboardOperativoDTO;

public interface DashboardService {
    DashboardOperativoDTO operativo();

    DashboardFinancieroDTO financiero();
}
