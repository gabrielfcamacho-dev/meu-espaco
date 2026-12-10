import { HttpInterceptorFn } from '@angular/common/http';

/** Pede JSON em todas as chamadas, para o Laravel responder erros em JSON. */
export const jsonInterceptor: HttpInterceptorFn = (request, next) =>
  next(request.clone({ setHeaders: { Accept: 'application/json' } }));
