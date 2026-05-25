import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import {
  InvoiceDataResponse,
  RegularisationRequest,
  RegularisationResponse,
  RegularisationStatsResponse,
  RegularisationStatsFilter,
  FailedRegularisationResponse,
  DashboardStatsResponse,
  BulkRegularisationResponse
} from '../models/models';

@Injectable({ providedIn: 'root' })
export class RegularisationService {
  private base = `${environment.apiUrl}/regularisation`;

  constructor(private http: HttpClient) {}

  fetchData(reference: string, amount?: string): Observable<InvoiceDataResponse> {
    let params = new HttpParams().set('reference', reference);
    if (amount) params = params.set('amount', amount);
    return this.http.get<InvoiceDataResponse>(`${this.base}/fetch`, { params });
  }

  process(req: RegularisationRequest): Observable<RegularisationResponse> {
    return this.http.post<RegularisationResponse>(`${this.base}/process`, req);
  }

  processBulk(file: File): Observable<BulkRegularisationResponse> {
    const formData = new FormData();
    formData.append('file', file);
    return this.http.post<BulkRegularisationResponse>(`${this.base}/process/bulk`, formData);
  }

  getStats(): Observable<RegularisationStatsResponse[]> {
    return this.http.get<RegularisationStatsResponse[]>(`${this.base}/stats`);
  }

  getStatsFiltered(filter: RegularisationStatsFilter): Observable<RegularisationStatsResponse[]> {
    let params = new HttpParams();
    if (filter.facturierName) params = params.set('facturierName', filter.facturierName);
    if (filter.fspSolutionLabel) params = params.set('fspSolutionLabel', filter.fspSolutionLabel);
    if (filter.status) params = params.set('status', filter.status);
    if (filter.processedBy) params = params.set('processedBy', filter.processedBy);
    if (filter.dateFrom) params = params.set('dateFrom', filter.dateFrom);
    if (filter.dateTo) params = params.set('dateTo', filter.dateTo);
    return this.http.get<RegularisationStatsResponse[]>(`${this.base}/stats/filter`, { params });
  }

  getDashboardStats(): Observable<DashboardStatsResponse> {
    return this.http.get<DashboardStatsResponse>(`${this.base}/stats/dashboard`);
  }

  getFailedRegularisations(): Observable<FailedRegularisationResponse[]> {
    return this.http.get<FailedRegularisationResponse[]>(`${this.base}/failed`);
  }

  resolveFailure(id: number): Observable<void> {
    return this.http.patch<void>(`${this.base}/failed/${id}/resolve`, {});
  }
}
