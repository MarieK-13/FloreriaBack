import { HttpContextToken, HttpErrorResponse } from '@angular/common/http';

export interface AppError {
  status: number;
  mensaje: string;
  errores?: Record<string, string>;
}

interface ApiErrorBody {
  mensaje?: string;
  errores?: Record<string, string>;
}

export const SILENT_ERRORS = new HttpContextToken<boolean>(() => false);

export function traducirError(err: unknown, esAuth = false): AppError {
  if (!(err instanceof HttpErrorResponse)) {
    return { status: -1, mensaje: 'Ocurrió un error inesperado. Inténtalo otra vez.' };
  }
  const cuerpo: ApiErrorBody =
    typeof err.error === 'object' && err.error !== null ? (err.error as ApiErrorBody) : {};

  switch (err.status) {
    case 0:
      return { status: 0, mensaje: 'No se pudo conectar con el servidor. Revisa tu conexión.' };
    case 400:
      return cuerpo.errores
        ? { status: 400, mensaje: 'Revisa los campos marcados.', errores: cuerpo.errores }
        : { status: 400, mensaje: cuerpo.mensaje ?? 'La solicitud no es válida.' };
    case 401:
      return {
        status: 401,
        mensaje: esAuth
          ? (cuerpo.mensaje ?? 'Email o contraseña incorrectos.')
          : 'Tu sesión expiró. Inicia sesión nuevamente.',
      };
    case 403:
      return {
        status: 403,
        mensaje:
          cuerpo.mensaje === 'El usuario está inactivo'
            ? 'Tu cuenta está inactiva. Contacta a la florería.'
            : 'No tienes permisos para realizar esta acción.',
      };
    case 404:
      return { status: 404, mensaje: cuerpo.mensaje ?? 'No encontramos lo que buscas.' };
    case 409:
      return {
        status: 409,
        mensaje: cuerpo.mensaje ?? 'La operación no se puede completar: el registro está en uso o ya existe.',
      };
    default:
      return { status: err.status, mensaje: 'El servidor tuvo un problema. Inténtalo en unos minutos.' };
  }
}

export function mensajeDeError(err: unknown): string {
  const error = traducirError(err);
  const primerCampo = error.errores ? Object.values(error.errores)[0] : undefined;
  return primerCampo ?? error.mensaje;
}
