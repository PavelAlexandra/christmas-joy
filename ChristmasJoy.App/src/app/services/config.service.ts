import { Injectable } from '@angular/core';
import { environment } from '../../environments/environment';

@Injectable()
export class ConfigService {
  private _apiURI: string;

  constructor() {
    this._apiURI = environment.baseUrl;
  }

  getApiURI() {
    return this._apiURI;
  }
}
