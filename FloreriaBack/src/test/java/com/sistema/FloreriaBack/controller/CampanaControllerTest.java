package com.sistema.FloreriaBack.controller;

import com.sistema.FloreriaBack.dto.response.CampanaResponseDTO;
import com.sistema.FloreriaBack.exception.BusinessRuleException;
import com.sistema.FloreriaBack.service.CampanaService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

import static org.hamcrest.Matchers.hasSize;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@ExtendWith(MockitoExtension.class)
class CampanaControllerTest extends BaseControllerTest {

    private MockMvc mockMvc;

    @Mock
    private CampanaService campanaService;

    @InjectMocks
    private CampanaController campanaController;

    @BeforeEach
    void setUp() {
        mockMvc = crearMockMvc(campanaController);
    }

    @Test
    @DisplayName("GET /api/campanas?activas=true - Retorna campañas activas")
    void listarActivas_Retorna200() throws Exception {
        CampanaResponseDTO dto = CampanaResponseDTO.builder()
                .id(UUID.randomUUID())
                .nombre("Primavera")
                .fechaInicio(LocalDate.now())
                .fechaFin(LocalDate.now().plusDays(10))
                .descuentoPorcentaje(15)
                .activa(true)
                .productoIds(List.of())
                .build();
        when(campanaService.listar(true)).thenReturn(List.of(dto));

        mockMvc.perform(get("/api/campanas").param("activas", "true"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].nombre").value("Primavera"));
    }

    @Test
    @DisplayName("POST /api/campanas - Fechas invertidas retorna 400 con mensaje")
    void crear_FechasInvalidas_Retorna400() throws Exception {
        when(campanaService.crear(any()))
                .thenThrow(new BusinessRuleException("La fecha de fin no puede ser anterior a la fecha de inicio"));

        String json = """
                {
                    "nombre": "Campaña Inválida",
                    "fechaInicio": "2026-12-10",
                    "fechaFin": "2026-12-01",
                    "descuentoPorcentaje": 15
                }
                """;

        mockMvc.perform(post("/api/campanas")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.mensaje").exists());
    }
}
