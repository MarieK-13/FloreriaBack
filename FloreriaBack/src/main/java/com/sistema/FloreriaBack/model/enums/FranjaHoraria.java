package com.sistema.FloreriaBack.model.enums;

import java.time.LocalTime;

public enum FranjaHoraria {
    MANANA(LocalTime.of(12, 30)),
    TARDE(LocalTime.of(16, 0)),
    NOCHE(LocalTime.of(19, 30));

    private final LocalTime fin;

    FranjaHoraria(LocalTime fin) {
        this.fin = fin;
    }

    public LocalTime getFin() {
        return fin;
    }
}
