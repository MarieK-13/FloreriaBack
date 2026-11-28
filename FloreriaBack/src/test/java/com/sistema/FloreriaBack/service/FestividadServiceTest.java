package com.sistema.FloreriaBack.service;

import com.sistema.FloreriaBack.dto.request.FestividadRequestDTO;
import com.sistema.FloreriaBack.dto.response.FestividadResponseDTO;
import com.sistema.FloreriaBack.exception.BusinessRuleException;
import com.sistema.FloreriaBack.model.Festividad;
import com.sistema.FloreriaBack.repository.FestividadRepository;
import com.sistema.FloreriaBack.service.impl.FestividadServiceImpl;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class FestividadServiceTest {

    @Mock
    private FestividadRepository repository;

    private FestividadServiceImpl service;

    @BeforeEach
    void setUp() {
        service = new FestividadServiceImpl(repository);
    }

    private Festividad festividad(String nombre, LocalDate inicio, LocalDate fin) {
        return Festividad.builder().id(UUID.randomUUID()).nombre(nombre)
                .mesInicio(inicio.getMonthValue()).diaInicio(inicio.getDayOfMonth())
                .mesFin(fin.getMonthValue()).diaFin(fin.getDayOfMonth())
                .activa(true).build();
    }

    @Test
    @DisplayName("Próximas: la que está en curso va primero y marca 0 días restantes")
    void proximas_EnCursoPrimero() {
        LocalDate hoy = LocalDate.now();
        Festividad enCurso = festividad("En curso", hoy.minusDays(1), hoy.plusDays(1));
        Festividad futura = festividad("Futura", hoy.plusDays(10), hoy.plusDays(12));
        when(repository.findByActivaTrue()).thenReturn(List.of(futura, enCurso));

        List<FestividadResponseDTO> resultado = service.proximas(3);

        assertEquals("En curso", resultado.get(0).nombre());
        assertTrue(resultado.get(0).enCurso());
        assertEquals(0, resultado.get(0).diasRestantes());
        assertEquals(10, resultado.get(1).diasRestantes());
    }

    @Test
    @DisplayName("Próximas: una festividad que ya pasó este año se calcula para el siguiente")
    void proximas_YaPasoEsteAnio_UsaSiguiente() {
        LocalDate hoy = LocalDate.now();
        Festividad pasada = festividad("Pasada", hoy.minusDays(20), hoy.minusDays(18));
        when(repository.findByActivaTrue()).thenReturn(List.of(pasada));

        FestividadResponseDTO resultado = service.proximas(1).get(0);

        assertEquals(hoy.minusDays(20).plusYears(1), resultado.proximaFechaInicio());
        assertFalse(resultado.enCurso());
    }

    @Test
    @DisplayName("Crear con una fecha inexistente (31 de febrero) lanza BusinessRuleException")
    void crear_FechaInexistente_LanzaExcepcion() {
        FestividadRequestDTO dto = new FestividadRequestDTO("X", null, null, 2, 31, 3, 1, null, true, List.of());

        assertThrows(BusinessRuleException.class, () -> service.crear(dto));
        verify(repository, never()).save(any());
    }
}
