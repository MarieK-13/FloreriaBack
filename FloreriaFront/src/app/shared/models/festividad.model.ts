export interface Festividad {
  id: string;
  nombre: string;
  ocasion: string | null;
  descripcion: string | null;
  mesInicio: number;
  diaInicio: number;
  mesFin: number;
  diaFin: number;
  imagenUrl: string | null;
  activa: boolean;
  items: string[];
  proximaFechaInicio: string;
  proximaFechaFin: string;
  diasRestantes: number;
  enCurso: boolean;
}

export type FestividadPayload = Pick<
  Festividad,
  'nombre' | 'ocasion' | 'descripcion' | 'mesInicio' | 'diaInicio' | 'mesFin' | 'diaFin' | 'imagenUrl' | 'activa' | 'items'
>;
