import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  RegularisationCarteRequest,
  RegularisationCarteResponse,
  RegularisationCarteStatsResponse,
  RegularisationCarteFilterRequest,
  FailedRegularisationCarteResponse,
  DashboardStatsResponse,
  BulkRegularisationCarteResponse
} from '../models/models';

@Injectable({ providedIn: 'root' })
export class RegularisationCarteService {
  private base = `${environment.apiUrl}/regularisation-carte`;

  constructor(private http: HttpClient) {}

  fetchData(reference: string, amount?: string): Observable<RegularisationCarteResponse> {
    let params = new HttpParams().set('reference', reference);
    if (amount) params = params.set('amount', amount);
    return this.http.get<RegularisationCarteResponse>(`${this.base}/fetch`, { params });
  }

  process(req: RegularisationCarteRequest): Observable<RegularisationCarteResponse> {
    return this.http.post<RegularisationCarteResponse>(`${this.base}/process`, req);
  }

  getStats(): Observable<RegularisationCarteStatsResponse[]> {
    return this.http.get<RegularisationCarteStatsResponse[]>(`${this.base}/stats`);
  }

  getStatsFiltered(filter: RegularisationCarteFilterRequest): Observable<RegularisationCarteStatsResponse[]> {
    let params = new HttpParams();
    if (filter.facturierName) params = params.set('facturierName', filter.facturierName);
    if (filter.status)        params = params.set('status', filter.status);
    if (filter.processedBy)   params = params.set('processedBy', filter.processedBy);
    if (filter.pan)           params = params.set('pan', filter.pan);
    if (filter.dateFrom)      params = params.set('dateFrom', filter.dateFrom);
    if (filter.dateTo)        params = params.set('dateTo', filter.dateTo);
    return this.http.get<RegularisationCarteStatsResponse[]>(`${this.base}/stats/filter`, { params });
  }

  getDashboardStats(): Observable<DashboardStatsResponse> {
    return this.http.get<DashboardStatsResponse>(`${this.base}/stats/dashboard`);
  }

  getFailedRegularisations(): Observable<FailedRegularisationCarteResponse[]> {
    return this.http.get<FailedRegularisationCarteResponse[]>(`${this.base}/failed`);
  }

  resolveFailure(id: number): Observable<void> {
    return this.http.patch<void>(`${this.base}/failed/${id}/resolve`, {});
  }
}
