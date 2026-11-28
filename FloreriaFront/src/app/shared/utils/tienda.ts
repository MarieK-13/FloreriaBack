export interface HorarioTienda {
  apertura: string;
  cierre: string;
  diasAbiertos: readonly number[];
}

export interface EstadoTienda {
  abierta: boolean;
  detalle: string;
}

const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];

function minutos(hora: string): number {
  const [h, m] = hora.split(':').map(Number);
  return h * 60 + m;
}

export function estadoTienda(horario: HorarioTienda, ahora = new Date()): EstadoTienda {
  const actual = ahora.getHours() * 60 + ahora.getMinutes();
  const abreHoy = horario.diasAbiertos.includes(ahora.getDay());
  if (abreHoy && actual >= minutos(horario.apertura) && actual < minutos(horario.cierre)) {
    return { abierta: true, detalle: `Cierra a las ${horario.cierre}` };
  }
  if (abreHoy && actual < minutos(horario.apertura)) {
    return { abierta: false, detalle: `Abre hoy a las ${horario.apertura}` };
  }
  for (let i = 1; i <= 7; i++) {
    const dia = (ahora.getDay() + i) % 7;
    if (horario.diasAbiertos.includes(dia)) {
      const cuando = i === 1 ? 'mañana' : `el ${DIAS[dia]}`;
      return { abierta: false, detalle: `Abre ${cuando} a las ${horario.apertura}` };
    }
  }
  return { abierta: false, detalle: 'Sin horario de atención' };
}
