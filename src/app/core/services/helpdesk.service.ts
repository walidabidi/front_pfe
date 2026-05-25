import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { HelpdeskTicketResponse } from '../models/models';

@Injectable({ providedIn: 'root' })
export class HelpdeskService {
  private base = `${environment.apiUrl}/helpdesk/tickets`;

  constructor(private http: HttpClient) {}

  /** Tous les tickets (USER = les siens, ADMIN = tous) */
  getAll(): Observable<HelpdeskTicketResponse[]> {
    return this.http.get<HelpdeskTicketResponse[]>(this.base);
  }

  /** Recherche par numéro de ticket helpdesk externe */
  getByTicketNumber(ticketNumber: string): Observable<HelpdeskTicketResponse[]> {
    return this.http.get<HelpdeskTicketResponse[]>(`${this.base}/by-number/${encodeURIComponent(ticketNumber)}`);
  }

  /** Filtrer par type : CARTE ou WALLET */
  getByType(type: 'CARTE' | 'WALLET'): Observable<HelpdeskTicketResponse[]> {
    return this.http.get<HelpdeskTicketResponse[]>(`${this.base}/by-type/${type}`);
  }

  /** Détail d'un ticket par son ID interne */
  getById(id: number): Observable<HelpdeskTicketResponse> {
    return this.http.get<HelpdeskTicketResponse>(`${this.base}/${id}`);
  }
}
