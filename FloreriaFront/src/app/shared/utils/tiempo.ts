export function formatearDuracion(milisegundos: number): string {
  const total = Math.max(0, Math.floor(milisegundos / 1000));
  const horas = Math.floor(total / 3600);
  const minutos = Math.floor((total % 3600) / 60);
  const segundos = total % 60;
  return [horas, minutos, segundos].map((n) => String(n).padStart(2, '0')).join(':');
}

export function fechaIsoLocal(fecha: Date): string {
  const mes = String(fecha.getMonth() + 1).padStart(2, '0');
  const dia = String(fecha.getDate()).padStart(2, '0');
  return `${fecha.getFullYear()}-${mes}-${dia}`;
}

export function fechaDesdeIso(iso: string): Date {
  const [anio, mes, dia] = iso.slice(0, 10).split('-').map(Number);
  return new Date(anio, mes - 1, dia);
}

export function diasHasta(fecha: Date, desde = new Date()): number {
  const inicio = new Date(desde.getFullYear(), desde.getMonth(), desde.getDate());
  return Math.round((fecha.getTime() - inicio.getTime()) / 86_400_000);
}

export function proximaOcurrenciaAnual(iso: string, desde = new Date()): Date {
  const original = fechaDesdeIso(iso);
  const hoy = new Date(desde.getFullYear(), desde.getMonth(), desde.getDate());
  const esteAnio = new Date(hoy.getFullYear(), original.getMonth(), original.getDate());
  return esteAnio >= hoy ? esteAnio : new Date(hoy.getFullYear() + 1, original.getMonth(), original.getDate());
}
