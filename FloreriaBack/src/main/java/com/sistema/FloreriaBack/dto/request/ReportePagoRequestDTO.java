package com.sistema.FloreriaBack.dto.request;

import com.sistema.FloreriaBack.model.enums.MetodoPago;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class ReportePagoRequestDTO {
    @NotNull(message = "Seleccione el método de pago")
    private MetodoPago metodoPago;

    @NotBlank(message = "Ingrese el número de operación")
    @Pattern(regexp = "^[A-Za-z0-9-]{4,50}$", message = "El número de operación debe tener entre 4 y 50 caracteres alfanuméricos")
    private String numeroOperacion;
}
