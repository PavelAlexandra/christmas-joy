import { Injectable } from '@angular/core';
import { ActivatedRouteSnapshot, BaseRouteReuseStrategy } from '@angular/router';

/**
 * Don't reuse route components, so navigating /profile/1 -> /profile/2
 * (or clicking the current link again) re-creates the component and reloads its data.
 *
 * Exception: when only the query string changes on the same page (e.g. /people?q=an while typing
 * in the filter box), keep the component. Re-creating it would replace the input and drop its focus
 * after every keystroke.
 */
@Injectable()
export class NoReuseStrategy extends BaseRouteReuseStrategy {
  override shouldReuseRoute(future: ActivatedRouteSnapshot, curr: ActivatedRouteSnapshot): boolean {
    return future.routeConfig === curr.routeConfig
      && sameValues(future.params, curr.params)
      && !sameValues(future.queryParams, curr.queryParams);
  }
}

function sameValues(a: Record<string, unknown>, b: Record<string, unknown>): boolean {
  const keys = Object.keys(a);
  return keys.length === Object.keys(b).length && keys.every(k => String(a[k]) === String(b[k]));
}
