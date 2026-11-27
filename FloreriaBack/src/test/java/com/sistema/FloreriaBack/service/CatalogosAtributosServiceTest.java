package com.sistema.FloreriaBack.service;

import com.sistema.FloreriaBack.dto.request.ColorRequestDTO;
import com.sistema.FloreriaBack.dto.request.OcasionRequestDTO;
import com.sistema.FloreriaBack.exception.BusinessRuleException;
import com.sistema.FloreriaBack.mapper.ColorMapper;
import com.sistema.FloreriaBack.mapper.OcasionMapper;
import com.sistema.FloreriaBack.model.Color;
import com.sistema.FloreriaBack.model.Ocasion;
import com.sistema.FloreriaBack.repository.ColorRepository;
import com.sistema.FloreriaBack.repository.OcasionRepository;
import com.sistema.FloreriaBack.repository.ProductoRepository;
import com.sistema.FloreriaBack.service.impl.ColorServiceImpl;
import com.sistema.FloreriaBack.service.impl.OcasionServiceImpl;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class CatalogosAtributosServiceTest {

    @Mock private ColorRepository colorRepository;
    @Mock private OcasionRepository ocasionRepository;
    @Mock private ProductoRepository productoRepository;

    private ColorServiceImpl colorService;
    private OcasionServiceImpl ocasionService;

    @BeforeEach
    void setUp() {
        colorService = new ColorServiceImpl(colorRepository, productoRepository, new ColorMapper());
        ocasionService = new OcasionServiceImpl(ocasionRepository, productoRepository, new OcasionMapper());
    }

    @Test
    @DisplayName("Registrar color duplicado lanza BusinessRuleException")
    void registrarColor_Duplicado_LanzaExcepcion() {
        when(colorRepository.existsByNombreIgnoreCase("Rojo")).thenReturn(true);

        assertThrows(BusinessRuleException.class,
                () -> colorService.registrar(new ColorRequestDTO("Rojo", "#C0392B")));
        verify(colorRepository, never()).save(any());
    }

    @Test
    @DisplayName("Eliminar color usado por productos lanza BusinessRuleException")
    void eliminarColor_EnUso_LanzaExcepcion() {
        UUID id = UUID.randomUUID();
        when(colorRepository.findById(id)).thenReturn(Optional.of(Color.builder().id(id).nombre("Rojo").build()));
        when(productoRepository.existsByColorIgnoreCase("Rojo")).thenReturn(true);

        assertThrows(BusinessRuleException.class, () -> colorService.eliminar(id));
        verify(colorRepository, never()).deleteById(any());
    }

    @Test
    @DisplayName("Registrar ocasión duplicada lanza BusinessRuleException")
    void registrarOcasion_Duplicada_LanzaExcepcion() {
        when(ocasionRepository.existsByNombreIgnoreCase("Aniversario")).thenReturn(true);

        assertThrows(BusinessRuleException.class,
                () -> ocasionService.registrar(new OcasionRequestDTO("Aniversario")));
        verify(ocasionRepository, never()).save(any());
    }

    @Test
    @DisplayName("Eliminar ocasión usada por productos lanza BusinessRuleException")
    void eliminarOcasion_EnUso_LanzaExcepcion() {
        UUID id = UUID.randomUUID();
        when(ocasionRepository.findById(id)).thenReturn(Optional.of(Ocasion.builder().id(id).nombre("Aniversario").build()));
        when(productoRepository.existeProductoConOcasion("Aniversario")).thenReturn(true);

        assertThrows(BusinessRuleException.class, () -> ocasionService.eliminar(id));
        verify(ocasionRepository, never()).deleteById(any());
    }
}
