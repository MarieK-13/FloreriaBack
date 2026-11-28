package com.sistema.FloreriaBack.model;

import com.sistema.FloreriaBack.model.enums.TipoMovimiento;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.OnDelete;
import org.hibernate.annotations.OnDeleteAction;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.UUID;

@Getter @Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@EqualsAndHashCode(of = "id")
@ToString(onlyExplicitlyIncluded = true)
@Entity
@Table(name = "movimiento_inventario", indexes = @Index(name = "idx_movimiento_producto_fecha", columnList = "producto_id, fecha"))
public class MovimientoInventario {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "producto_id", nullable = false)
    private UUID productoId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "producto_id", insertable = false, updatable = false,
            foreignKey = @ForeignKey(name = "fk_movimiento_producto"))
    @OnDelete(action = OnDeleteAction.CASCADE)
    private Producto producto;

    @Column(nullable = false)
    private String productoNombre;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 25)
    private TipoMovimiento tipo;

    @Column(nullable = false)
    private Integer cantidad;

    @Column(nullable = false)
    private Integer stockAntes;

    @Column(nullable = false)
    private Integer stockDespues;

    @Column(length = 120)
    private String proveedor;

    @Column(precision = 10, scale = 2)
    private BigDecimal costoUnitario;

    @Column(name = "costo_total", precision = 12, scale = 2)
    private BigDecimal costoTotal;

    @Column(length = 250)
    private String nota;

    @Column(name = "pedido_id")
    private UUID pedidoId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "pedido_id", insertable = false, updatable = false,
            foreignKey = @ForeignKey(name = "fk_movimiento_pedido"))
    private Pedido pedido;

    private UUID usuarioId;

    @Column(nullable = false, length = 120)
    private String usuarioNombre;

    @Column(nullable = false)
    private LocalDateTime fecha;
}
