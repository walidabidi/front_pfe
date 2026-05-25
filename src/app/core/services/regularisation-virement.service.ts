import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  RegularisationVirementRequest,
  RegularisationVirementResponse,
  RegularisationVirementStatsResponse,
  RegularisationVirementFilterRequest,
  FailedRegularisationVirementResponse,
  DashboardStatsResponse,
  InvoiceDataResponse
} from '../models/models';

@Injectable({ providedIn: 'root' })
export class RegularisationVirementService {
  private base = `${environment.apiUrl}/regularisation/virement`;

  constructor(private http: HttpClient) {}

  fetchData(reference: string, amount?: string): Observable<InvoiceDataResponse> {
    let params = new HttpParams().set('reference', reference);
    if (amount) params = params.set('amount', amount);
    return this.http.get<InvoiceDataResponse>(`${this.base}/fetch`, { params });
  }

  process(req: RegularisationVirementRequest): Observable<RegularisationVirementResponse> {
    return this.http.post<RegularisationVirementResponse>(`${this.base}/process`, req);
  }

  getStats(): Observable<RegularisationVirementStatsResponse[]> {
    return this.http.get<RegularisationVirementStatsResponse[]>(`${this.base}/stats`);
  }

  getStatsFiltered(filter: RegularisationVirementFilterRequest): Observable<RegularisationVirementStatsResponse[]> {
    let params = new HttpParams();
    if (filter.facturierName) params = params.set('facturierName', filter.facturierName);
    if (filter.status)        params = params.set('status', filter.status);
    if (filter.processedBy)   params = params.set('processedBy', filter.processedBy);
    if (filter.dateFrom)      params = params.set('dateFrom', filter.dateFrom);
    if (filter.dateTo)        params = params.set('dateTo', filter.dateTo);
    return this.http.get<RegularisationVirementStatsResponse[]>(`${this.base}/stats/filter`, { params });
  }

  getDashboardStats(): Observable<DashboardStatsResponse> {
    return this.http.get<DashboardStatsResponse>(`${this.base}/stats/dashboard`);
  }

  getFailedRegularisations(): Observable<FailedRegularisationVirementResponse[]> {
    return this.http.get<FailedRegularisationVirementResponse[]>(`${this.base}/failed`);
  }

  resolveFailure(id: number): Observable<void> {
    return this.http.patch<void>(`${this.base}/failed/${id}/resolve`, {});
  }
}
