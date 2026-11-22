import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { catchError, throwError } from 'rxjs';

/**
 * Attaches the JWT to every API request and handles 401/403 globally.
 *
 * On 401/403 the stored token is cleared (401 only) and the page is reloaded,
 * which makes the AuthGuard redirect to the login screen.
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const token = localStorage.getItem('auth_token');
  const authReq = token && token !== 'undefined'
    ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } })
    : req;

  return next(authReq).pipe(
    catchError((error: HttpErrorResponse) => {
      const reloadCount = (window.location.href.match(/\?/g) || []).length;

      if (error.status === 401 && reloadCount < 2) {
        console.log('The authentication session expired or the user is not authorized. Force refresh of the current page.');
        localStorage.removeItem('auth_token');
        window.location.href = window.location.href + '?' + new Date().getMilliseconds();
      }
      if (error.status === 403 && reloadCount < 2) {
        console.log('The authentication session expired or the user is not authorized. Force refresh of the current page.');
        window.location.href = window.location.href;
      }

      return throwError(() => error);
    })
  );
};
