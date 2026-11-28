package com.sistema.FloreriaBack.model;

import com.sistema.FloreriaBack.model.enums.EstadoPedido;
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
@Table(name = "pedido_historial_estado", indexes = @Index(name = "idx_historial_pedido", columnList = "pedido_id"))
public class PedidoHistorial {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "pedido_id", nullable = false)
    private UUID pedidoId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "pedido_id", insertable = false, updatable = false,
            foreignKey = @ForeignKey(name = "fk_historial_pedido"))
    private Pedido pedido;

    @Enumerated(EnumType.STRING)
    @Column(length = 30)
    private EstadoPedido estadoAnterior;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private EstadoPedido estadoNuevo;

    private UUID usuarioId;

    @Column(nullable = false, length = 120)
    private String usuarioNombre;

    @Column(length = 250)
    private String motivo;

    @Column(nullable = false)
    private LocalDateTime fecha;
}
