import { Injectable, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { IPublicClientApplication, PublicClientApplication } from '@azure/msal-browser';

import { environment } from '../../environments/environment';
import { AuthService } from './auth.service';

/**
 * "Sign in with Microsoft".
 *
 * Flow: loginRedirect() sends the user to Microsoft; Microsoft redirects back to the app
 * with an ID token; handleRedirect() (run at startup) picks it up and exchanges it with
 * our backend (POST /api/authorize/microsoft) for the app's own token — the same token
 * the password login produces — so the rest of the app doesn't care how you signed in.
 */
@Injectable({ providedIn: 'root' })
export class MicrosoftAuthService {
  readonly isConfigured = !!(environment.msal?.clientId && environment.msal?.tenantId);
  readonly error = signal('');
  readonly busy = signal(false);

  private appPromise: Promise<IPublicClientApplication> | null = null;

  constructor(private auth: AuthService) { }

  /** Called once at startup: completes a sign-in when Microsoft redirects back to us. */
  async handleRedirect(): Promise<void> {
    if (!this.isConfigured) {
      return;
    }
    try {
      const app = await this.getApp();
      const result = await app.handleRedirectPromise();
      if (result?.idToken) {
        this.busy.set(true);
        await firstValueFrom(this.auth.loginWithMicrosoft(result.idToken));
      }
    } catch (error) {
      this.error.set(this.describe(error));
    } finally {
      this.busy.set(false);
    }
  }

  /** Sends the browser to Microsoft's sign-in page. */
  async signIn(): Promise<void> {
    if (!this.isConfigured) {
      this.error.set('Microsoft sign-in is not configured.');
      return;
    }
    this.error.set('');
    this.busy.set(true);
    try {
      const app = await this.getApp();
      await app.loginRedirect({
        scopes: ['openid', 'profile', 'email'],
        prompt: 'select_account'
      });
    } catch (error) {
      this.busy.set(false);
      this.error.set(this.describe(error));
    }
  }

  private getApp(): Promise<IPublicClientApplication> {
    if (!this.appPromise) {
      this.appPromise = PublicClientApplication.createPublicClientApplication({
        auth: {
          clientId: environment.msal.clientId,
          authority: `https://login.microsoftonline.com/${environment.msal.tenantId}`,
          redirectUri: environment.msal.redirectUri || `${window.location.origin}/`,
          navigateToLoginRequestUrl: false
        },
        cache: { cacheLocation: 'sessionStorage' }
      });
    }
    return this.appPromise;
  }

  private describe(error: any): string {
    // backend errors arrive as plain strings (see BaseService.handleError)
    if (typeof error === 'string' && error.trim()) {
      return error.trim();
    }
    if (error?.errorCode === 'user_cancelled') {
      return 'Sign-in was cancelled.';
    }
    return error?.errorMessage || error?.message || 'Microsoft sign-in failed. Please try again.';
  }
}
