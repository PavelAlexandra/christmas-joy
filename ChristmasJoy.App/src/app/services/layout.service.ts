import { Injectable, signal } from '@angular/core';

/** Shared UI state for the app shell (mobile sidebar drawer). */
@Injectable({ providedIn: 'root' })
export class LayoutService {
  readonly menuOpen = signal(false);

  toggleMenu() { this.menuOpen.update(open => !open); }
  closeMenu() { this.menuOpen.set(false); }
}
