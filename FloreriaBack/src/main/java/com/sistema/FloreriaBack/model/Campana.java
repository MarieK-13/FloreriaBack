package com.sistema.FloreriaBack.model;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDate;
import java.util.HashSet;
import java.util.Set;
import java.util.UUID;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@EqualsAndHashCode(of = "id")
@ToString(exclude = "productos")
@Entity
@Table(name = "campana")
public class Campana {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(nullable = false, unique = true, length = 100)
    private String nombre;

    @Column(length = 500)
    private String descripcion;

    @Column(nullable = false)
    private LocalDate fechaInicio;

    @Column(nullable = false)
    private LocalDate fechaFin;

    @Column(nullable = false)
    private Integer descuentoPorcentaje;

    @Builder.Default
    @Column(nullable = false)
    private Boolean activa = true;

    @Column(length = 500)
    private String imagenUrl;

    @Builder.Default
    @ManyToMany
    @JoinTable(
            name = "campana_producto",
            joinColumns = @JoinColumn(name = "campana_id"),
            inverseJoinColumns = @JoinColumn(name = "producto_id")
    )
    private Set<Producto> productos = new HashSet<>();
}
