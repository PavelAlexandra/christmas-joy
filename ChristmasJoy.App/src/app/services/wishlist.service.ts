import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, catchError } from 'rxjs';

import { ConfigService } from './config.service';
import { BaseService } from './base.service';
import { WishListItem } from '../models/WishListItem';

@Injectable()
export class WishlistService extends BaseService {
  private baseUrl: string;

  constructor(private http: HttpClient, private configService: ConfigService) {
    super();
    this.baseUrl = configService.getApiURI();
  }

  saveItem(item: WishListItem): Observable<any> {
    const payload = this.toPayload(item);
    const endpoint = payload.id === 0 ? '/wishList/add/' : '/wishList/update/';
    return this.http.post<any>(this.baseUrl + endpoint, payload)
      .pipe(catchError(err => this.handleError(err)));
  }

  deleteItem(item: WishListItem): Observable<any> {
    return this.http.post<any>(this.baseUrl + '/wishList/delete', this.toPayload(item))
      .pipe(catchError(err => this.handleError(err)));
  }

  /** Only the fields the API knows, with numeric ids (the API rejects ids sent as strings). */
  private toPayload(item: WishListItem) {
    return {
      id: Number(item.id) || 0,
      userId: Number(item.userId) || 0,
      item: item.item
    };
  }
}
