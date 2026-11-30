package com.sistema.FloreriaBack.service;

import com.sistema.FloreriaBack.dto.request.BannerRequestDTO;
import com.sistema.FloreriaBack.dto.response.BannerResponseDTO;
import com.sistema.FloreriaBack.exception.ResourceNotFoundException;
import com.sistema.FloreriaBack.mapper.BannerMapper;
import com.sistema.FloreriaBack.model.Banner;
import com.sistema.FloreriaBack.repository.BannerRepository;
import com.sistema.FloreriaBack.service.impl.BannerServiceImpl;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class BannerServiceTest {
    @Mock
    private BannerRepository bannerRepository;

    private BannerServiceImpl bannerService;

    @BeforeEach
    void setUp() {
        bannerService = new BannerServiceImpl(bannerRepository, new BannerMapper());
    }

    @Test
    @DisplayName("Registrar banner aplica defaults de orden y activo")
    void registrar_Exitoso() {
        BannerRequestDTO dto = new BannerRequestDTO("Primavera", "Nuevos ramos", "https://img/b.jpg", "/catalogo", null, null);
        when(bannerRepository.save(any(Banner.class))).thenAnswer(inv -> {
            Banner b = inv.getArgument(0);
            b.setId(UUID.randomUUID());
            return b;
        });

        BannerResponseDTO res = bannerService.registrar(dto);

        assertEquals("Primavera", res.getTitulo());
        assertEquals(0, res.getOrden());
        assertTrue(res.getActivo());
    }

    @Test
    @DisplayName("Registrar banner guarda si el texto se muestra sobre la foto")
    void registrar_SinTextoSobreLaFoto() {
        BannerRequestDTO dto = new BannerRequestDTO("Navidad", null, "https://img/n.jpg", null, 1, true, false);
        when(bannerRepository.save(any(Banner.class))).thenAnswer(inv -> inv.getArgument(0));

        BannerResponseDTO res = bannerService.registrar(dto);

        assertEquals(false, res.getMostrarTexto());
    }

    @Test
    @DisplayName("Listar con soloActivos=true consulta banners activos ordenados")
    void listar_SoloActivos() {
        when(bannerRepository.findByActivoTrueOrderByOrdenAsc()).thenReturn(List.of());

        bannerService.listar(true);

        verify(bannerRepository, times(1)).findByActivoTrueOrderByOrdenAsc();
        verify(bannerRepository, never()).findAllByOrderByOrdenAsc();
    }

    @Test
    @DisplayName("Buscar banner inexistente lanza ResourceNotFoundException")
    void buscarPorId_NoEncontrado() {
        UUID id = UUID.randomUUID();
        when(bannerRepository.findById(id)).thenReturn(Optional.empty());

        assertThrows(ResourceNotFoundException.class, () -> bannerService.buscarPorId(id));
    }
}
