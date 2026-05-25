import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import { UserResponse, UserRequest, CreateAdminRequest, AdminStats, ApiResponse, UserActivityStats } from '../models/models';

@Injectable({ providedIn: 'root' })
export class UserService {
  private adminBase = `${environment.apiUrl}/admin`;
  private userBase = `${environment.apiUrl}/users`;

  constructor(private http: HttpClient) {}

  // ── Admin endpoints ────────────────────────────────────────────────────────

  getUsers(): Observable<UserResponse[]> {
    return this.http.get<ApiResponse<UserResponse[]>>(`${this.adminBase}/users`).pipe(
      map(r => r?.data ?? (r as any))
    );
  }

  getUserById(id: number): Observable<UserResponse> {
    return this.http.get<ApiResponse<UserResponse>>(`${this.adminBase}/users/${id}`).pipe(
      map(r => r?.data ?? (r as any))
    );
  }

  createUser(req: UserRequest): Observable<UserResponse> {
    return this.http.post<ApiResponse<UserResponse>>(`${this.adminBase}/users`, req).pipe(
      map(r => r?.data ?? (r as any))
    );
  }

  createAdmin(req: CreateAdminRequest): Observable<UserResponse> {
    return this.http.post<ApiResponse<UserResponse>>(`${this.adminBase}/admins`, req).pipe(
      map(r => r?.data ?? (r as any))
    );
  }

  updateUser(id: number, req: Partial<UserRequest>): Observable<UserResponse> {
    return this.http.put<ApiResponse<UserResponse>>(`${this.adminBase}/users/${id}`, req).pipe(
      map(r => r?.data ?? (r as any))
    );
  }

  deleteUser(id: number): Observable<void> {
    return this.http.delete<void>(`${this.adminBase}/users/${id}`);
  }

  activateUser(id: number): Observable<void> {
    return this.http.patch<void>(`${this.adminBase}/users/${id}/activate`, {});
  }

  deactivateUser(id: number): Observable<void> {
    return this.http.patch<void>(`${this.adminBase}/users/${id}/deactivate`, {});
  }

  getAdminStats(): Observable<AdminStats> {
    return this.http.get<ApiResponse<AdminStats>>(`${this.adminBase}/stats`).pipe(
      map(r => r?.data ?? (r as any))
    );
  }

  getUsersCreatedByMe(): Observable<UserResponse[]> {
    return this.http.get<ApiResponse<UserResponse[]>>(`${this.adminBase}/users/created-by-me`).pipe(
      map(r => r?.data ?? (r as any))
    );
  }

  // ── User self-service endpoints ────────────────────────────────────────────

  getMyProfile(): Observable<UserResponse> {
    return this.http.get<ApiResponse<UserResponse>>(`${this.userBase}/me`).pipe(
      map(r => r?.data ?? (r as any))
    );
  }

  updateMyProfile(req: Partial<UserRequest>): Observable<UserResponse> {
    return this.http.put<ApiResponse<UserResponse>>(`${this.userBase}/me`, req).pipe(
      map(r => r?.data ?? (r as any))
    );
  }

  // ── Admin: activity stats per user ────────────────────────────────────────

  getUsersActivityStats(): Observable<UserActivityStats[]> {
    return this.http.get<ApiResponse<UserActivityStats[]>>(`${this.adminBase}/users/activity-stats`).pipe(
      map(r => r?.data ?? (r as any))
    );
  }
}
