package com.sistema.FloreriaBack.dto.request;

import com.sistema.FloreriaBack.model.enums.FranjaHoraria;
import jakarta.validation.Valid;
import jakarta.validation.constraints.FutureOrPresent;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class CheckoutClienteRequestDTO {
    @NotNull(message = "La fecha de recojo es obligatoria")
    @FutureOrPresent(message = "La fecha de recojo no puede ser pasada")
    private LocalDate fechaRecojo;

    @NotNull(message = "La franja horaria es obligatoria")
    private FranjaHoraria franjaHoraria;

    @NotBlank(message = "Indique quién recogerá el pedido")
    @Size(max = 100, message = "El nombre no debe superar 100 caracteres")
    private String nombreRecoge;

    @Pattern(regexp = "^$|^(\\+?51)?[\\s-]*9([\\s-]*\\d){8}$",
            message = "Ingrese un celular válido de 9 dígitos (ej. 987 654 321)")
    private String telefonoRecoge;

    @Size(max = 300, message = "El mensaje de la tarjeta no debe superar 300 caracteres")
    private String mensajeTarjeta;

    @Size(max = 500, message = "Las instrucciones no deben superar 500 caracteres")
    private String instruccionesEntrega;

    @NotEmpty(message = "El pedido debe incluir al menos un producto")
    @Valid
    private List<DetallePedidoRequestDTO> detalles;
}
