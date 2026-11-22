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
    const endpoint = item.id == '0' ? '/wishList/add/' : '/wishList/update/';
    return this.http.post<any>(this.baseUrl + endpoint, item)
      .pipe(catchError(err => this.handleError(err)));
  }

  deleteItem(item: WishListItem): Observable<any> {
    return this.http.post<any>(this.baseUrl + '/wishList/delete', item)
      .pipe(catchError(err => this.handleError(err)));
  }
}
