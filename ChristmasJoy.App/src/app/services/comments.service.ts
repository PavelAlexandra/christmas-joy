import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, catchError } from 'rxjs';

import { ConfigService } from './config.service';
import { BaseService } from './base.service';
import { Comment } from '../models/Comment';

@Injectable()
export class CommentsService extends BaseService {
  private baseUrl: string;

  constructor(private http: HttpClient, private configService: ConfigService) {
    super();
    this.baseUrl = configService.getApiURI();
  }

  saveItem(item: Comment): Observable<any> {
    return this.http.post<any>(this.baseUrl + '/comments/add/', item)
      .pipe(catchError(err => this.handleError(err)));
  }

  getComments(userId: number, isPersonal: boolean): Observable<any> {
    return this.http.get<any>(this.baseUrl + '/comments/all/' + userId)
      .pipe(catchError(err => this.handleError(err)));
  }

  likeComment(userId: number, commentId: string): Observable<any> {
    return this.http.post<any>(this.baseUrl + '/comments/like/' + userId, { commentId: Number(commentId) })
      .pipe(catchError(err => this.handleError(err)));
  }
}
