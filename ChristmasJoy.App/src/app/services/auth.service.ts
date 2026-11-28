import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, catchError, map } from 'rxjs';
import { jwtDecode } from 'jwt-decode';

import { ConfigService } from './config.service';
import { BaseService } from './base.service';
import { LoggedInUser } from '../models/LoggedInUser';

@Injectable()
export class AuthService extends BaseService {
  private baseUrl: string = '';
  private currentUser: LoggedInUser;

  // Observable navItem source
  private _authNavStatusSource = new BehaviorSubject<boolean>(false);
  private _authCurrentUserSource = new BehaviorSubject<LoggedInUser>(new LoggedInUser());
  // Observable navItem stream
  authNavStatus$ = this._authNavStatusSource.asObservable();
  authCurrentUser$ = this._authCurrentUserSource.asObservable();

  constructor(private http: HttpClient, private configService: ConfigService) {
    super();

    const tokenExpired = this.isTokenExpired();

    if (!tokenExpired) {
      this.setCurrentUser(null);
    }
    this._authNavStatusSource.next(!tokenExpired);
    this._authCurrentUserSource.next(this.currentUser);
    this.baseUrl = configService.getApiURI();
  }

  setCurrentUser(token: string) {
    if (token === undefined || token == null) token = this.getToken();
    if (token === 'undefined' || token == null) {
      this.currentUser = null;
      return;
    }

    const decoded = jwtDecode<any>(token);
    if (decoded) {
      this.currentUser = new LoggedInUser();
      this.currentUser.IsAdmin = decoded.role === 'Admin';
      // tokens issued before the flag existed have no claim: non-admins always took part
      this.currentUser.IsSecretSanta = decoded.isSecretSanta !== undefined
        ? decoded.isSecretSanta === 'true'
        : decoded.role !== 'Admin';
      this.currentUser.Email = decoded.sub;
      this.currentUser.Id = +decoded.id;
    } else {
      this.currentUser = null;
    }
  }

  getTokenExpirationDate(token: string): Date {
    if (token === undefined || token == null) token = this.getToken();
    if (token === 'undefined' || token == null) return null;
    const decoded = jwtDecode<any>(token);

    if (decoded.exp === undefined) return null;

    const date = new Date(0);
    date.setUTCSeconds(decoded.exp);
    return date;
  }

  getToken(): string {
    return localStorage.getItem('auth_token');
  }

  setToken(token: string): void {
    localStorage.setItem('auth_token', token);
  }

  isTokenExpired(token?: string): boolean {
    if (token === undefined || token == null) token = this.getToken();
    if (token === 'undefined' || token == null) return true;

    const date = this.getTokenExpirationDate(token);
    if (date === undefined || date == null) return false;
    return !(date.valueOf() > new Date().valueOf());
  }

  login(email: string, password: string) {
    return this.http
      .post<any>(this.baseUrl + '/authorize', { Email: email, Password: password })
      .pipe(
        map(res => this.completeLogin(res)),
        catchError(err => this.handleError(err))
      );
  }

  /** Exchanges a Microsoft ID token for this app's token (same token as the password login). */
  loginWithMicrosoft(idToken: string) {
    return this.http
      .post<any>(this.baseUrl + '/authorize/microsoft', { IdToken: idToken })
      .pipe(
        map(res => this.completeLogin(res)),
        catchError(err => this.handleError(err))
      );
  }

  private completeLogin(res: any): boolean {
    this.setToken(res.access_token);
    this.setCurrentUser(res.access_token);

    this._authNavStatusSource.next(true);
    this._authCurrentUserSource.next(this.currentUser);

    return true;
  }

  logout() {
    localStorage.removeItem('auth_token');
    this._authNavStatusSource.next(false);
  }

  getCurrentUser() {
    return this.currentUser;
  }

  isLoggedIn() {
    const isLoggedIn = !this.isTokenExpired();
    this._authNavStatusSource.next(isLoggedIn);
    return isLoggedIn;
  }
}
