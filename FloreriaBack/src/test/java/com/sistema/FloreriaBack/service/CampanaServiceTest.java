package com.sistema.FloreriaBack.service;

import com.sistema.FloreriaBack.dto.request.CampanaRequestDTO;
import com.sistema.FloreriaBack.dto.response.CampanaResponseDTO;
import com.sistema.FloreriaBack.exception.BusinessRuleException;
import com.sistema.FloreriaBack.exception.ResourceNotFoundException;
import com.sistema.FloreriaBack.mapper.CampanaMapper;
import com.sistema.FloreriaBack.model.Campana;
import com.sistema.FloreriaBack.model.Producto;
import com.sistema.FloreriaBack.repository.CampanaRepository;
import com.sistema.FloreriaBack.repository.ProductoRepository;
import com.sistema.FloreriaBack.service.impl.CampanaServiceImpl;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class CampanaServiceTest {

    @Mock
    private CampanaRepository campanaRepository;

    @Mock
    private ProductoRepository productoRepository;

    private CampanaServiceImpl campanaService;
    private UUID productoId;
    private Producto producto;
    private CampanaRequestDTO request;

    @BeforeEach
    void setUp() {
        campanaService = new CampanaServiceImpl(campanaRepository, productoRepository, new CampanaMapper());
        productoId = UUID.randomUUID();
        producto = Producto.builder().id(productoId).nombre("Rosas").build();

        request = new CampanaRequestDTO(
                "San Valentín",
                "Descuento especial",
                LocalDate.now(),
                LocalDate.now().plusDays(5),
                15,
                true,
                null,
                List.of(productoId)
        );
    }

    @Test
    @DisplayName("Crear campaña válida con productos existentes")
    void crear_Exitoso() {
        when(campanaRepository.existsByNombreIgnoreCase("San Valentín")).thenReturn(false);
        when(productoRepository.findAllById(Set.of(productoId))).thenReturn(List.of(producto));
        when(campanaRepository.save(any(Campana.class))).thenAnswer(inv -> {
            Campana c = inv.getArgument(0);
            c.setId(UUID.randomUUID());
            return c;
        });

        CampanaResponseDTO res = campanaService.crear(request);

        assertNotNull(res.getId());
        assertEquals("San Valentín", res.getNombre());
        assertEquals(List.of(productoId), res.getProductoIds());
    }

    @Test
    @DisplayName("Crear campaña con fechaFin anterior a fechaInicio lanza BusinessRuleException")
    void crear_FechasInvalidas_LanzaExcepcion() {
        request.setFechaFin(request.getFechaInicio().minusDays(1));

        assertThrows(BusinessRuleException.class, () -> campanaService.crear(request));
        verify(campanaRepository, never()).save(any());
    }

    @Test
    @DisplayName("Crear campaña con producto inexistente lanza ResourceNotFoundException")
    void crear_ProductoInexistente_LanzaExcepcion() {
        when(campanaRepository.existsByNombreIgnoreCase("San Valentín")).thenReturn(false);
        when(productoRepository.findAllById(Set.of(productoId))).thenReturn(List.of());

        assertThrows(ResourceNotFoundException.class, () -> campanaService.crear(request));
        verify(campanaRepository, never()).save(any());
    }

    @Test
    @DisplayName("Listar con soloActivas=true invoca buscarActivas")
    void listar_SoloActivas() {
        when(campanaRepository.buscarActivas(any(LocalDate.class))).thenReturn(List.of());

        campanaService.listar(true);

        verify(campanaRepository, times(1)).buscarActivas(any(LocalDate.class));
        verify(campanaRepository, never()).listarConProductos();
    }
}
