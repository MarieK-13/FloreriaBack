package com.sistema.FloreriaBack.dto.request;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.UUID;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class AjusteInventarioRequestDTO {
    public enum Motivo { CONTEO, MERMA, DANIO, VENCIDO }

    @NotNull(message = "El producto es obligatorio")
    private UUID productoId;

    @NotNull(message = "Indique el stock real")
    @Min(value = 0, message = "El stock no puede ser negativo")
    private Integer nuevoStock;

    @NotNull(message = "Indique el motivo")
    private Motivo motivo;

    @NotBlank(message = "Explique el ajuste en la nota")
    @Size(max = 250, message = "La nota no debe superar 250 caracteres")
    private String nota;
}
