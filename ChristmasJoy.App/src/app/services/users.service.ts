import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, catchError } from 'rxjs';

import { BaseService } from './base.service';
import { ConfigService } from './config.service';
import { User } from '../models/User';

@Injectable()
export class UsersService extends BaseService {
  private baseUrl: string;

  constructor(private http: HttpClient, private configService: ConfigService) {
    super();
    this.baseUrl = configService.getApiURI();
  }

  getAllUsers(): Observable<User[]> {
    return this.http.get<User[]>(this.baseUrl + '/logins')
      .pipe(catchError(err => this.handleError(err)));
  }

  saveUser(user: User): Observable<any> {
    const endpoint = user.id == 0 ? '/logins/AddUser/' : '/logins/UpdateUser/';
    return this.http.post<any>(this.baseUrl + endpoint, user)
      .pipe(catchError(err => this.handleError(err)));
  }

  getAllUserData(id: number): Observable<any> {
    return this.http.get<any>(this.baseUrl + '/users/getUserData/' + id)
      .pipe(catchError(err => this.handleError(err)));
  }

  setSecretSanta(santaUserId: number): Observable<any> {
    return this.http.get<any>(this.baseUrl + '/users/getReceiver/' + santaUserId)
      .pipe(catchError(err => this.handleError(err)));
  }

  getUsersStatusMap(): Observable<any> {
    return this.http.get<any>(this.baseUrl + '/users/getMap/')
      .pipe(catchError(err => this.handleError(err)));
  }

  getAllUserStatuses(): Observable<any> {
    return this.http.get<any>(this.baseUrl + '/users/getStatuses/')
      .pipe(catchError(err => this.handleError(err)));
  }

  uploadFile(file: File, password: string): Observable<any> {
    const formData: FormData = new FormData();
    formData.append('password', password);
    formData.append('file', file, file.name);

    return this.http.post<any>(this.baseUrl + '/logins/UploadUsers/', formData)
      .pipe(catchError(err => this.handleError(err)));
  }
}
