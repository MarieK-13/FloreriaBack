package com.sistema.FloreriaBack.dto.request;

import jakarta.validation.constraints.NotNull;
import lombok.Data;
import lombok.EqualsAndHashCode;
import lombok.NoArgsConstructor;

import java.util.UUID;

@Data
@EqualsAndHashCode(callSuper = true)
@NoArgsConstructor
public class PedidoRequestDTO extends CheckoutClienteRequestDTO {
    @NotNull(message = "El ID del usuario es obligatorio")
    private UUID usuarioId;
}
