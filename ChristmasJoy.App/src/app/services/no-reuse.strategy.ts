import { Injectable } from '@angular/core';
import { BaseRouteReuseStrategy } from '@angular/router';

/**
 * Never reuse route components, so navigating /profile/1 -> /profile/2
 * (or clicking the current link again) re-creates the component and reloads its data.
 */
@Injectable()
export class NoReuseStrategy extends BaseRouteReuseStrategy {
  override shouldReuseRoute(): boolean {
    return false;
  }
}
