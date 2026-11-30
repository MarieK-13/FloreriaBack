export interface Banner {
  id: string;
  titulo: string;
  subtitulo?: string | null;
  imagenUrl: string;
  enlace?: string | null;
  orden: number;
  activo: boolean;
  mostrarTexto?: boolean;
}
