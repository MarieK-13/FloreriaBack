package com.sistema.FloreriaBack.repository;

import com.sistema.FloreriaBack.model.Banner;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface BannerRepository extends JpaRepository<Banner, UUID> {
    List<Banner> findByActivoTrueOrderByOrdenAsc();
    List<Banner> findAllByOrderByOrdenAsc();
}
