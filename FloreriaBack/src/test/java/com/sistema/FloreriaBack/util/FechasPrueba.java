package com.sistema.FloreriaBack.util;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.ZoneId;

public final class FechasPrueba {

    private FechasPrueba() {
    }

    public static LocalDate proximoDiaHabil() {
        LocalDate fecha = LocalDate.now(ZoneId.of("America/Lima")).plusDays(1);
        return fecha.getDayOfWeek() == DayOfWeek.SUNDAY ? fecha.plusDays(1) : fecha;
    }
}
