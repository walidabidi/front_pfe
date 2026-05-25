import { Injectable, signal, NgZone } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { tap } from 'rxjs/operators';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { LoginRequest, LoginResponse } from '../models/models';

const INACTIVITY_LIMIT_MS = 15 * 60 * 1000;
const TOKEN_KEY           = 'access_token';
const USER_KEY            = 'current_user';
const LAST_ACTIVITY_KEY   = 'last_activity';
const SESSION_ALIVE_KEY   = 'session_alive';

@Injectable({ providedIn: 'root' })
export class AuthService {

  currentUser = signal<LoginResponse | null>(this.loadUser());

  private inactivityTimer: any = null;

  private readonly ACTIVITY_EVENTS = [
    'mousemove', 'mousedown', 'keydown',
    'touchstart', 'scroll', 'click'
  ];

  constructor(
    private http:   HttpClient,
    private router: Router,
    private zone:   NgZone
  ) {
    this.checkSessionOnStartup();
  }

  // ── Login ─────────────────────────────────────────────────
  // POST /api/auth/signin
  // Response (flat):
  // { accessToken, tokenType, id, username, roles: ["Admin"|"User"] }

  login(req: LoginRequest): Observable<any> {
    return this.http.post<any>(`${environment.apiUrl}/auth/signin`, req).pipe(
      tap(res => {
        const roles: string[] = (res?.roles ?? []).map((r: string) => r.trim());

        const normalized: LoginResponse = {
          accessToken:  res?.accessToken  ?? '',
          refreshToken: res?.refreshToken ?? '',
          tokenType:    res?.tokenType    ?? 'Bearer',
          username:     res?.username     ?? '',
          roles,
        };

        if (!normalized.accessToken) {
          console.error('[AuthService] accessToken manquant :', res);
          throw new Error('Token manquant dans la réponse du serveur');
        }

        localStorage.setItem(TOKEN_KEY,           normalized.accessToken);
        localStorage.setItem(USER_KEY,            JSON.stringify(normalized));
        localStorage.setItem(LAST_ACTIVITY_KEY,   Date.now().toString());
        sessionStorage.setItem(SESSION_ALIVE_KEY, '1');

        this.currentUser.set(normalized);
        this.startInactivityWatcher();
      })
    );
  }

  // ── Logout ────────────────────────────────────────────────

  logout(): void {
    this.stopInactivityWatcher();
    this.http.post(`${environment.apiUrl}/auth/logout`, {}).subscribe({ error: () => {} });
    this.clearSession();
    this.router.navigate(['/login']);
  }

  // ── Token / session ───────────────────────────────────────

  getToken(): string | null {
    return localStorage.getItem(TOKEN_KEY);
  }

  isLoggedIn(): boolean {
    return !!this.getToken();
  }

  // Roles exacts retournés par le backend : "Admin" | "User"
  isAdmin(): boolean {
    return this.hasRole('Admin');
  }

  isUser(): boolean {
    return this.hasRole('User');
  }

  hasRole(role: string): boolean {
    return this.currentUser()?.roles?.includes(role) ?? false;
  }

  // ── Inactivity watcher ────────────────────────────────────

  startInactivityWatcher(): void {
    this.stopInactivityWatcher();
    this.zone.runOutsideAngular(() => {
      this.ACTIVITY_EVENTS.forEach(ev =>
        window.addEventListener(ev, this.onUserActivity, { passive: true })
      );
    });
    this.resetTimer();
  }

  stopInactivityWatcher(): void {
    this.ACTIVITY_EVENTS.forEach(ev =>
      window.removeEventListener(ev, this.onUserActivity)
    );
    if (this.inactivityTimer) {
      clearTimeout(this.inactivityTimer);
      this.inactivityTimer = null;
    }
  }

  private onUserActivity = (): void => {
    localStorage.setItem(LAST_ACTIVITY_KEY, Date.now().toString());
    this.resetTimer();
  };

  private resetTimer(): void {
    if (this.inactivityTimer) clearTimeout(this.inactivityTimer);
    this.inactivityTimer = setTimeout(() => {
      this.zone.run(() => {
        if (this.isLoggedIn()) this.logout();
      });
    }, INACTIVITY_LIMIT_MS);
  }

  // ── Startup check ─────────────────────────────────────────

  private checkSessionOnStartup(): void {
    const token        = localStorage.getItem(TOKEN_KEY);
    const sessionAlive = sessionStorage.getItem(SESSION_ALIVE_KEY);

    if (!token) return;

    if (!sessionAlive) {
      console.info('[AuthService] Fermeture navigateur détectée — nettoyage');
      this.clearSession();
      return;
    }

    const lastActivity = localStorage.getItem(LAST_ACTIVITY_KEY);
    if (!lastActivity) { this.clearSession(); return; }

    const elapsed = Date.now() - parseInt(lastActivity, 10);
    if (elapsed > INACTIVITY_LIMIT_MS) {
      this.clearSession();
    } else {
      this.startInactivityWatcher();
    }
  }

  // ── Helpers ───────────────────────────────────────────────

  private clearSession(): void {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    localStorage.removeItem(LAST_ACTIVITY_KEY);
    sessionStorage.removeItem(SESSION_ALIVE_KEY);
    this.currentUser.set(null);
  }

  private loadUser(): LoginResponse | null {
    try {
      const raw = localStorage.getItem(USER_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }
}