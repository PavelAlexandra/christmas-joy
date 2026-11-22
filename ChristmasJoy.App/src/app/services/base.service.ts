import { HttpErrorResponse } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';

export abstract class BaseService {

  protected handleError(error: HttpErrorResponse | any): Observable<never> {
    const applicationError = error?.headers?.get?.('Application-Error');

    // either applicationError in header or model error in body
    if (applicationError) {
      return throwError(() => applicationError);
    }

    let modelStateErrors = '';
    const serverError = error?.error;

    if (serverError && typeof serverError === 'object') {
      // ProgressEvent (network failure) has a `type` property and is skipped
      if (!serverError.type) {
        for (const key in serverError) {
          if (serverError[key]) {
            modelStateErrors += serverError[key] + '\n';
          }
        }
      }
    } else if (typeof serverError === 'string') {
      modelStateErrors = serverError;
    }

    return throwError(() => modelStateErrors || 'Server error');
  }
}
