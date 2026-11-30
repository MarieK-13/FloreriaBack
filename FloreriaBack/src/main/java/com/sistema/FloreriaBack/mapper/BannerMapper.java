package com.sistema.FloreriaBack.mapper;

import com.sistema.FloreriaBack.dto.request.BannerRequestDTO;
import com.sistema.FloreriaBack.dto.response.BannerResponseDTO;
import com.sistema.FloreriaBack.model.Banner;
import org.springframework.stereotype.Component;

@Component
public class BannerMapper {
    public Banner toEntity(BannerRequestDTO dto) {
        return Banner.builder()
                .titulo(dto.getTitulo().trim())
                .subtitulo(dto.getSubtitulo())
                .imagenUrl(dto.getImagenUrl().trim())
                .enlace(dto.getEnlace())
                .orden(dto.getOrden() != null ? dto.getOrden() : 0)
                .activo(dto.getActivo() != null ? dto.getActivo() : true)
                .mostrarTexto(dto.getMostrarTexto() != null ? dto.getMostrarTexto() : true)
                .build();
    }

    public void actualizarEntidad(Banner banner, BannerRequestDTO dto) {
        banner.setTitulo(dto.getTitulo().trim());
        banner.setSubtitulo(dto.getSubtitulo());
        banner.setImagenUrl(dto.getImagenUrl().trim());
        banner.setEnlace(dto.getEnlace());
        if (dto.getOrden() != null) {
            banner.setOrden(dto.getOrden());
        }
        if (dto.getActivo() != null) {
            banner.setActivo(dto.getActivo());
        }
        if (dto.getMostrarTexto() != null) {
            banner.setMostrarTexto(dto.getMostrarTexto());
        }
    }

    public BannerResponseDTO toResponseDTO(Banner banner) {
        return BannerResponseDTO.builder()
                .id(banner.getId())
                .titulo(banner.getTitulo())
                .subtitulo(banner.getSubtitulo())
                .imagenUrl(banner.getImagenUrl())
                .enlace(banner.getEnlace())
                .orden(banner.getOrden())
                .activo(banner.getActivo())
                .mostrarTexto(!Boolean.FALSE.equals(banner.getMostrarTexto()))
                .build();
    }
}
