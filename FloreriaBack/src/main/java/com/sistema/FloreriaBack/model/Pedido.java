package com.sistema.FloreriaBack.model;

import com.sistema.FloreriaBack.model.enums.EstadoPedido;
import com.sistema.FloreriaBack.model.enums.FranjaHoraria;
import com.sistema.FloreriaBack.model.enums.MetodoPago;
import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Getter @Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@EqualsAndHashCode(of = "id")
@ToString(exclude = "detalles")
@Entity
@Table(name = "pedidos", indexes = {
        @Index(name = "idx_pedido_usuario_estado", columnList = "usuario_id, estado"),
        @Index(name = "idx_pedido_estado_expira", columnList = "estado, expira_en")
})
public class Pedido {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(nullable = false)
    private LocalDateTime fechaPedido;

    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal total;

    @Column(nullable = false, length = 250)
    private String direccionEntrega;

    @Column(length = 500)
    private String instruccionesEntrega;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private EstadoPedido estado;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "usuario_id", nullable = false)
    private Usuario usuario;

    private LocalDate fechaRecojo;

    @Enumerated(EnumType.STRING)
    @Column(length = 10)
    private FranjaHoraria franjaHoraria;

    @Column(length = 100)
    private String nombreRecoge;

    @Column(length = 20)
    private String telefonoRecoge;

    @Column(length = 300)
    private String mensajeTarjeta;

    @Enumerated(EnumType.STRING)
    @Column(length = 20)
    private MetodoPago metodoPago;

    @Column(length = 50)
    private String numeroOperacion;

    @Column(name = "expira_en")
    private LocalDateTime expiraEn;

    private LocalDateTime fechaPagoConfirmado;

    @Column(length = 6)
    private String codigoRecojo;

    private LocalDate limiteRecojo;

    @Column(length = 250)
    private String motivoCancelacion;

    @Builder.Default
    @OneToMany(mappedBy = "pedido", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<DetallePedido> detalles = new ArrayList<>();

    public void addDetalle(DetallePedido detalle) {
        detalles.add(detalle);
        detalle.setPedido(this);
    }
}
