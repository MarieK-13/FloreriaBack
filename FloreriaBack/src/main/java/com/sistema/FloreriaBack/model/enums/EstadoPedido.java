package com.sistema.FloreriaBack.model.enums;

import java.util.EnumSet;
import java.util.Map;
import java.util.Set;

public enum EstadoPedido {
    PENDIENTE_PAGO,
    PAGO_POR_VALIDAR,
    PAGADO,
    EN_PREPARACION,
    LISTO_PARA_RECOJO,
    ENTREGADO,
    CANCELADO,
    NO_RECOGIDO;

    public static final Set<EstadoPedido> VENTA =
            EnumSet.of(PAGADO, EN_PREPARACION, LISTO_PARA_RECOJO, ENTREGADO, NO_RECOGIDO);

    private static final Set<EstadoPedido> REPONEN_STOCK_AL_CANCELAR =
            EnumSet.of(PENDIENTE_PAGO, PAGO_POR_VALIDAR, PAGADO);

    private static final Map<EstadoPedido, Set<EstadoPedido>> TRANSICIONES = Map.of(
            PENDIENTE_PAGO, EnumSet.of(PAGO_POR_VALIDAR, CANCELADO),
            PAGO_POR_VALIDAR, EnumSet.of(PAGADO, PENDIENTE_PAGO, CANCELADO),
            PAGADO, EnumSet.of(EN_PREPARACION, CANCELADO),
            EN_PREPARACION, EnumSet.of(LISTO_PARA_RECOJO),
            LISTO_PARA_RECOJO, EnumSet.of(ENTREGADO, NO_RECOGIDO),
            ENTREGADO, EnumSet.noneOf(EstadoPedido.class),
            CANCELADO, EnumSet.noneOf(EstadoPedido.class),
            NO_RECOGIDO, EnumSet.noneOf(EstadoPedido.class)
    );

    public boolean puedePasarA(EstadoPedido destino) {
        return TRANSICIONES.getOrDefault(this, EnumSet.noneOf(EstadoPedido.class)).contains(destino);
    }

    public Set<EstadoPedido> siguientes() {
        return EnumSet.copyOf(TRANSICIONES.getOrDefault(this, EnumSet.noneOf(EstadoPedido.class)));
    }

    public boolean reponeStockAlCancelar() {
        return REPONEN_STOCK_AL_CANCELAR.contains(this);
    }
}
