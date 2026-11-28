package com.sistema.FloreriaBack.model;

import jakarta.persistence.*;
import lombok.*;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Getter @Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@EqualsAndHashCode(of = "id")
@ToString(exclude = "items")
@Entity
@Table(name = "festividad")
public class Festividad {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(nullable = false, unique = true, length = 80)
    private String nombre;

    @Column(length = 60)
    private String ocasion;

    @Column(length = 300)
    private String descripcion;

    @Column(nullable = false)
    private Integer mesInicio;

    @Column(nullable = false)
    private Integer diaInicio;

    @Column(nullable = false)
    private Integer mesFin;

    @Column(nullable = false)
    private Integer diaFin;

    @Column(length = 500)
    private String imagenUrl;

    @Builder.Default
    @Column(nullable = false)
    private Boolean activa = true;

    @Builder.Default
    @ElementCollection
    @CollectionTable(name = "festividad_items", joinColumns = @JoinColumn(name = "festividad_id"))
    @OrderColumn(name = "orden")
    @Column(name = "item", length = 120)
    private List<String> items = new ArrayList<>();
}
