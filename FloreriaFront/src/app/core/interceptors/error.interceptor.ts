import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { ToastService } from '../../shared/components/toast-notification/service/toast.service';
import { SILENT_ERRORS, traducirError } from '../errors/app-error';

export const errorInterceptor: HttpInterceptorFn = (request, next) => {
  const toast = inject(ToastService);

  return next(request).pipe(
    catchError((error: unknown) => {
      const silencioso = request.context.get(SILENT_ERRORS);
      if (!silencioso && error instanceof HttpErrorResponse && (error.status === 0 || error.status >= 500)) {
        toast.mostrar('Algo salió mal', traducirError(error).mensaje, 'error');
      }
      return throwError(() => error);
    }),
  );
};
