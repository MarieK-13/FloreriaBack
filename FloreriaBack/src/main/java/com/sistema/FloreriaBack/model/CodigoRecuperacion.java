package com.sistema.FloreriaBack.model;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;
import java.util.UUID;

@Getter @Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@EqualsAndHashCode(of = "id")
@ToString(onlyExplicitlyIncluded = true)
@Entity
@Table(name = "codigo_recuperacion", indexes = @Index(name = "idx_codigo_recuperacion_usuario", columnList = "usuario_id"))
public class CodigoRecuperacion {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "usuario_id", nullable = false)
    private UUID usuarioId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "usuario_id", insertable = false, updatable = false,
            foreignKey = @ForeignKey(name = "fk_codigo_recuperacion_usuario"))
    private Usuario usuario;

    @Column(nullable = false)
    private String codigoHash;

    @Column(nullable = false)
    private LocalDateTime creadoEn;

    @Column(nullable = false)
    private LocalDateTime expiraEn;

    @Builder.Default
    @Column(nullable = false)
    private int intentos = 0;

    @Builder.Default
    @Column(nullable = false)
    private boolean usado = false;
}
