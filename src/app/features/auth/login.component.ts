import { Component, signal } from '@angular/core';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule],
  styles: [`
    * { box-sizing: border-box; margin: 0; padding: 0; }

    :host {
      --star-green:        #7AB51D;
      --star-green-dark:   #5a8a10;
      --star-green-light:  rgba(122,181,29,0.15);
      --star-navy:         #162412;
      --star-navy-mid:     #1e3318;
      --star-navy-soft:    #243d1c;
      --star-text-light:   rgba(255,255,255,0.92);
      --star-muted-light:  rgba(255,255,255,0.52);
      --star-accent:       #a8d84e;
      /* right panel */
      --rp-bg:             #eef0eb;
      --rp-card:           #f7f8f5;
      --rp-border:         #d4d8ce;
      --rp-text:           #1f2a1a;
      --rp-muted:          #5f6b57;
      font-family: 'Segoe UI', 'Helvetica Neue', Arial, sans-serif;
    }

    .page {
      min-height: 100vh;
      display: flex;
      background: var(--rp-bg);
    }

    /* ══ LEFT PANEL — dark navy green ══ */
    .panel-left {
      display: none;
      width: 48%;
      flex-direction: column;
      justify-content: space-between;
      padding: 3rem;
      background: var(--star-navy);
      position: relative;
      overflow: hidden;
    }
    @media (min-width: 1024px) { .panel-left { display: flex; } }

    /* subtle grid overlay */
    .panel-left::after {
      content: '';
      position: absolute;
      inset: 0;
      opacity: 0.03;
      background-image:
        linear-gradient(rgba(255,255,255,0.8) 1px, transparent 1px),
        linear-gradient(90deg, rgba(255,255,255,0.8) 1px, transparent 1px);
      background-size: 48px 48px;
      pointer-events: none;
    }

    /* glow blobs */
    .panel-left::before {
      content: '';
      position: absolute;
      bottom: -80px; right: -80px;
      width: 400px; height: 400px;
      background: radial-gradient(circle, rgba(122,181,29,0.1), transparent 65%);
      pointer-events: none;
    }

    .blob-top {
      position: absolute;
      top: -60px; left: -60px;
      width: 300px; height: 300px;
      background: radial-gradient(circle, rgba(122,181,29,0.07), transparent 65%);
      pointer-events: none;
    }

    .brand-logo {
      display: flex;
      align-items: center;
      gap: 14px;
      position: relative; z-index: 1;
    }

    .star-icon { width: 48px; height: 48px; }

    .brand-name { display: flex; flex-direction: column; }
    .brand-name span:first-child {
      font-size: 26px;
      font-weight: 800;
      color: #fff;
      letter-spacing: -0.5px;
      line-height: 1;
    }
    .brand-name span:last-child {
      font-size: 11px;
      color: var(--star-muted-light);
      letter-spacing: 0.08em;
      text-transform: uppercase;
      margin-top: 3px;
    }

    .divider {
      width: 40px; height: 2px;
      margin-top: 10px;
      background: linear-gradient(90deg, var(--star-green), transparent);
    }

    .panel-hero { position: relative; z-index: 1; }

    .hero-tag {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      background: var(--star-green-light);
      border: 1px solid rgba(122,181,29,0.25);
      color: var(--star-accent);
      border-radius: 20px;
      font-size: 11px;
      font-weight: 600;
      padding: 4px 12px;
      margin-bottom: 20px;
      letter-spacing: 0.06em;
      text-transform: uppercase;
    }

    .hero-tag::before {
      content: '';
      width: 5px; height: 5px;
      border-radius: 50%;
      background: var(--star-green);
      animation: blink 2s ease-in-out infinite;
    }

    @keyframes blink {
      0%, 100% { opacity: 1; }
      50%       { opacity: 0.3; }
    }

    .hero-title {
      font-size: 42px;
      font-weight: 800;
      color: #fff;
      line-height: 1.05;
      letter-spacing: -1.5px;
      margin-bottom: 14px;
    }
    .hero-title em {
      font-style: normal;
      color: var(--star-green);
    }

    .hero-sub {
      font-size: 14px;
      color: var(--star-muted-light);
      line-height: 1.7;
      max-width: 310px;
      margin-bottom: 34px;
    }

    .feature-list { display: flex; flex-direction: column; gap: 14px; }
    .feature-item { display: flex; align-items: flex-start; gap: 12px; }

    .feature-dot {
      width: 34px; height: 34px;
      border-radius: 10px;
      background: rgba(122,181,29,0.12);
      border: 1px solid rgba(122,181,29,0.2);
      display: flex; align-items: center; justify-content: center;
      flex-shrink: 0;
    }
    .feature-dot svg { width: 16px; height: 16px; stroke: var(--star-accent); }

    .feature-text strong {
      display: block;
      font-size: 13px;
      font-weight: 600;
      color: var(--star-text-light);
    }
    .feature-text span { font-size: 12px; color: var(--star-muted-light); }

    /* Ticker */
    .ticker-wrap { overflow: hidden; flex: 1; min-width: 0; }
    .ticker-track {
      display: inline-flex;
      align-items: center;
      white-space: nowrap;
      animation: tickerScroll 30s linear infinite;
    }
    .ticker-track:hover { animation-play-state: paused; }
    .ticker-item {
      font-size: 11px;
      color: var(--star-muted-light);
      padding: 0 16px;
      letter-spacing: 0.01em;
      font-family: 'Plus Jakarta Sans', sans-serif;
    }
    .ticker-item strong { color: var(--star-accent); font-weight: 600; }
    .ticker-sep { color: var(--star-green); font-size: 7px; opacity: 0.4; }
    @keyframes tickerScroll {
      from { transform: translateX(0); }
      to   { transform: translateX(-50%); }
    }
    .ticker-bar {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 8px 12px;
      border-radius: 10px;
      background: rgba(255,255,255,0.04);
      border: 1px solid rgba(255,255,255,0.07);
      position: relative; z-index: 1;
    }
    .ticker-ping {
      position: relative; flex-shrink: 0;
    }
    .ticker-ping-dot {
      width: 6px; height: 6px;
      border-radius: 50%;
      background: var(--star-green);
    }
    .ticker-ping-ring {
      position: absolute;
      inset: 0;
      width: 6px; height: 6px;
      border-radius: 50%;
      background: var(--star-green);
      opacity: 0.4;
      animation: ping 1.5s ease-in-out infinite;
    }
    @keyframes ping {
      0%   { transform: scale(1); opacity: 0.4; }
      100% { transform: scale(2.5); opacity: 0; }
    }

    /* ══ RIGHT PANEL ══ */
    .panel-right {
      flex: 1;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 2rem;
      background: var(--rp-bg);
    }

    .form-wrapper {
      width: 100%;
      max-width: 400px;
      animation: slideUp 0.4s ease both;
    }
    @keyframes slideUp {
      from { opacity: 0; transform: translateY(14px); }
      to   { opacity: 1; transform: translateY(0); }
    }

    /* Mobile logo */
    .mobile-logo { text-align: center; margin-bottom: 2.5rem; }
    @media (min-width: 1024px) { .mobile-logo { display: none; } }

    .mobile-logo-icon {
      width: 60px; height: 60px;
      margin: 0 auto 10px;
      background: var(--star-navy);
      border-radius: 16px;
      display: flex; align-items: center; justify-content: center;
    }
    .mobile-logo-title {
      font-size: 20px;
      font-weight: 800;
      color: var(--rp-text);
    }

    .form-header { margin-bottom: 24px; }
    .form-title {
      font-size: 23px;
      font-weight: 800;
      color: var(--rp-text);
      letter-spacing: -0.5px;
      margin-bottom: 4px;
    }
    .form-sub { font-size: 13px; color: var(--rp-muted); }

    .form-card {
      background: var(--rp-card);
      border: 1px solid var(--rp-border);
      border-radius: 18px;
      padding: 28px;
      box-shadow: 0 2px 16px rgba(22,36,18,0.08), 0 1px 3px rgba(22,36,18,0.04);
    }

    .guarantee-row {
      display: flex;
      align-items: center;
      gap: 8px;
      background: rgba(122,181,29,0.08);
      border: 1px solid rgba(122,181,29,0.2);
      border-radius: 9px;
      padding: 9px 12px;
      margin-bottom: 18px;
    }
    .guarantee-row svg { width: 15px; height: 15px; stroke: var(--star-green-dark); flex-shrink: 0; }
    .guarantee-row span { font-size: 12px; color: var(--star-green-dark); font-weight: 500; }

    .error-box {
      margin-bottom: 16px;
      padding: 11px 13px;
      border-radius: 9px;
      display: flex; align-items: flex-start; gap: 9px;
      font-size: 13px;
      background: rgba(239,68,68,0.05);
      border: 1px solid rgba(239,68,68,0.15);
      color: #dc2626;
    }
    .error-box svg { width: 15px; height: 15px; flex-shrink: 0; margin-top: 1px; }

    .field { margin-bottom: 16px; }
    .field-label {
      display: block;
      font-size: 11px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      color: var(--rp-muted);
      margin-bottom: 6px;
    }

    .input-field {
      width: 100%;
      padding: 10px 13px;
      border: 1.5px solid var(--rp-border);
      border-radius: 10px;
      font-size: 14px;
      color: var(--rp-text);
      background: #fff;
      transition: border-color 0.15s, box-shadow 0.15s;
      outline: none;
    }
    .input-field::placeholder { color: #b0b8a8; }
    .input-field:focus {
      border-color: var(--star-green);
      box-shadow: 0 0 0 3px rgba(122,181,29,0.12);
    }

    .pass-wrap { position: relative; }
    .pass-toggle {
      position: absolute;
      right: 11px; top: 50%;
      transform: translateY(-50%);
      background: none; border: none; cursor: pointer;
      padding: 4px; border-radius: 6px;
      color: #9ca393;
      display: flex; transition: color 0.15s;
    }
    .pass-toggle:hover { color: var(--star-green-dark); }
    .pass-toggle svg { width: 15px; height: 15px; }

    .btn-submit {
      width: 100%;
      padding: 12px;
      border: none;
      border-radius: 11px;
      font-size: 14px;
      font-weight: 700;
      cursor: pointer;
      background: var(--star-navy);
      color: #fff;
      display: flex; align-items: center; justify-content: center; gap: 8px;
      margin-top: 6px;
      transition: background 0.15s, transform 0.1s;
      letter-spacing: 0.01em;
    }
    .btn-submit:hover:not(:disabled) { background: var(--star-navy-soft); }
    .btn-submit:active:not(:disabled) { transform: scale(0.99); }
    .btn-submit:disabled { opacity: 0.45; cursor: not-allowed; }
    .btn-submit svg { width: 17px; height: 17px; }
    .spin { animation: spin 0.7s linear infinite; }
    @keyframes spin { to { transform: rotate(360deg); } }

    .form-footer {
      text-align: center;
      font-size: 11px;
      color: var(--rp-muted);
      margin-top: 18px;
      opacity: 0.75;
    }
  `],
  template: `
  <div class="page">

    <!-- ═══ LEFT PANEL — dark navy ═══ -->
    <div class="panel-left">
      <div class="blob-top"></div>

      <!-- Logo -->
      <div class="brand-logo">
        <svg class="star-icon" viewBox="0 0 52 52" xmlns="http://www.w3.org/2000/svg">
          <polygon points="26,4 31.7,19.8 48.5,19.8 35.1,29.6 40.8,45.4 26,35.6 11.2,45.4 16.9,29.6 3.5,19.8 20.3,19.8"
                   fill="#7AB51D"/>
        </svg>
        <div class="brand-name">
          <span>STAR</span>
          <span>Assurances — تأمينات</span>
          <div class="divider"></div>
        </div>
      </div>

      <!-- Hero -->
      <div class="panel-hero">
        <div class="hero-tag">Assurance Auto</div>
        <h2 class="hero-title">
          Gérez votre<br/>
          <em>assurance</em><br/>
          en ligne
        </h2>
        <p class="hero-sub">
          Consultez vos polices, déclarez un sinistre et gérez vos contrats auto depuis votre espace sécurisé.
        </p>
        <div class="feature-list">
          <div class="feature-item">
            <div class="feature-dot">
              <svg fill="none" viewBox="0 0 24 24" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"/></svg>
            </div>
            <div class="feature-text">
              <strong>Déclaration de sinistre</strong>
              <span>En ligne, 24h/24 et 7j/7</span>
            </div>
          </div>
          <div class="feature-item">
            <div class="feature-dot">
              <svg fill="none" viewBox="0 0 24 24" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/></svg>
            </div>
            <div class="feature-text">
              <strong>Consultation des polices</strong>
              <span>Accès immédiat à vos documents</span>
            </div>
          </div>
          <div class="feature-item">
            <div class="feature-dot">
              <svg fill="none" viewBox="0 0 24 24" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z"/></svg>
            </div>
            <div class="feature-text">
              <strong>Paiement des primes</strong>
              <span>Règlement sécurisé en ligne</span>
            </div>
          </div>
        </div>
      </div>

      <!-- Ticker -->
      <div class="ticker-bar">
        <div class="ticker-ping">
          <div class="ticker-ping-dot"></div>
          <div class="ticker-ping-ring"></div>
        </div>
        <div class="ticker-wrap">
          <div class="ticker-track">
            <span class="ticker-item">Couverture <strong>Tous Risques · RC · Vol · Incendie</strong></span>
            <span class="ticker-sep">◆</span>
            <span class="ticker-item">Réseau de <strong>+200 agences</strong> en Tunisie</span>
            <span class="ticker-sep">◆</span>
            <span class="ticker-item">Assistance <strong>dépannage 24h/24</strong></span>
            <span class="ticker-sep">◆</span>
            <span class="ticker-item">Renouvellement auto <strong>en 2 minutes</strong></span>
            <span class="ticker-sep">◆</span>
            <span class="ticker-item">Couverture <strong>Tous Risques · RC · Vol · Incendie</strong></span>
            <span class="ticker-sep">◆</span>
            <span class="ticker-item">Réseau de <strong>+200 agences</strong> en Tunisie</span>
            <span class="ticker-sep">◆</span>
            <span class="ticker-item">Assistance <strong>dépannage 24h/24</strong></span>
            <span class="ticker-sep">◆</span>
            <span class="ticker-item">Renouvellement auto <strong>en 2 minutes</strong></span>
            <span class="ticker-sep">◆</span>
          </div>
        </div>
      </div>
    </div>

    <!-- ═══ RIGHT PANEL — light sage grey ═══ -->
    <div class="panel-right">
      <div class="form-wrapper">

        <!-- Mobile logo -->
        <div class="mobile-logo">
          <div class="mobile-logo-icon">
            <svg viewBox="0 0 52 52" xmlns="http://www.w3.org/2000/svg" width="30" height="30">
              <polygon points="26,4 31.7,19.8 48.5,19.8 35.1,29.6 40.8,45.4 26,35.6 11.2,45.4 16.9,29.6 3.5,19.8 20.3,19.8"
                       fill="#7AB51D"/>
            </svg>
          </div>
          <p class="mobile-logo-title">STAR Assurances</p>
        </div>

        <div class="form-header">
          <h2 class="form-title">Connexion</h2>
          <p class="form-sub">Accédez à votre espace assurance auto</p>
        </div>

        <div class="form-card">

          <div class="guarantee-row">
            <svg fill="none" viewBox="0 0 24 24" stroke-width="2">
              <path stroke-linecap="round" stroke-linejoin="round"
                d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"/>
            </svg>
            <span>Connexion sécurisée — Vos données sont protégées</span>
          </div>

          @if (error()) {
            <div class="error-box">
              <svg fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                  d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/>
              </svg>
              {{ error() }}
            </div>
          }

          <div class="field">
            <label class="field-label">Identifiant / N° de police</label>
            <input type="text" class="input-field" [(ngModel)]="username"
              (keyup.enter)="onSubmit()" placeholder="Ex : 12345678"
              autocomplete="username"/>
          </div>

          <div class="field">
            <label class="field-label">Mot de passe</label>
            <div class="pass-wrap">
              <input [type]="showPass() ? 'text' : 'password'" class="input-field"
                style="padding-right: 44px;"
                [(ngModel)]="password" (keyup.enter)="onSubmit()"
                placeholder="••••••••" autocomplete="current-password"/>
              <button class="pass-toggle" type="button" (click)="showPass.set(!showPass())">
                @if (showPass()) {
                  <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                    <path stroke-linecap="round" stroke-linejoin="round"
                      d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21"/>
                  </svg>
                } @else {
                  <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/>
                    <path stroke-linecap="round" stroke-linejoin="round"
                      d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"/>
                  </svg>
                }
              </button>
            </div>
          </div>

          <button class="btn-submit" (click)="onSubmit()"
            [disabled]="!username || !password || loading()">
            @if (loading()) {
              <svg class="spin" fill="none" viewBox="0 0 24 24">
                <circle cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4" opacity="0.25"/>
                <path fill="currentColor" opacity="0.75"
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
              </svg>
              Connexion en cours…
            } @else {
              Se connecter
              <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M13 7l5 5m0 0l-5 5m5-5H6"/>
              </svg>
            }
          </button>
        </div>

        <p class="form-footer">
          © 2026 STAR Assurances — Société Tunisienne d'Assurance et de Réassurance. Tous droits réservés.
        </p>
      </div>
    </div>
  </div>
  `
})
export class LoginComponent {
  username = '';
  password = '';
  error    = signal('');
  loading  = signal(false);
  showPass = signal(false);

  constructor(private auth: AuthService, private router: Router) {}

  onSubmit() {
    if (!this.username || !this.password || this.loading()) return;
    this.loading.set(true);
    this.error.set('');
    this.auth.login({ username: this.username, password: this.password }).subscribe({
      next: () => this.router.navigate(['/dashboard']),
      error: (e) => {
        this.error.set(e?.error?.message ?? 'Identifiants incorrects. Veuillez réessayer.');
        this.loading.set(false);
      }
    });
  }
}