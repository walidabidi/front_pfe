import { Component, signal, computed, OnInit, OnDestroy } from '@angular/core';
import { RouterOutlet, RouterLink, RouterLinkActive, Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../core/services/auth.service';
import { RegularisationService } from '../../core/services/regularisation.service';
import { RegularisationCarteService } from '../../core/services/regularisation-carte.service';
import { forkJoin } from 'rxjs';

@Component({
  selector: 'app-layout',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, CommonModule],
  template: `
  <div class="flex h-screen overflow-hidden" style="background: var(--surface-bg);">

    <!-- Sidebar -->
    <aside class="w-64 flex-shrink-0 flex flex-col"
           style="background: var(--brand-navy); border-right: 1px solid rgba(255,255,255,0.06);">

      <!-- Logo -->
      <div class="px-5 py-6 border-b" style="border-color: rgba(255,255,255,0.06);">
        <div class="flex items-center gap-3">
          <div class="w-11 h-11 rounded-2xl flex items-center justify-center"
               style="background: linear-gradient(135deg, #0ea5e9, #14b8a6); box-shadow: 0 6px 18px rgba(20,184,166,0.35);">
            <svg class="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                d="M13 3L4 14h7v7l9-11h-7z"/>
            </svg>
          </div>
          <div class="leading-tight">
            <h1 class="text-lg font-extrabold text-white">
              Star<span style="color:#14b8a6;">Assurance</span>
            </h1>
            <div class="flex items-center gap-1 mt-0.5">
              <div class="w-6 h-[1px]" style="background: rgba(255,255,255,0.2);"></div>
            
            </div>
          </div>
        </div>
      </div>

      <!-- Navigation -->
      <nav class="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        <a routerLink="/dashboard" routerLinkActive="active" class="nav-link">
          <span class="flex-1">Gestion Voitures</span>
        </a>
        <a routerLink="/regularisation" routerLinkActive="active" class="nav-link">
          <span class="flex-1">Gestion Agences</span>
        </a>
        <a routerLink="/stats" routerLinkActive="active" class="nav-link">
          <span class="flex-1">Gestion Agents</span>
        </a>
        <a routerLink="/failed" routerLinkActive="active" class="nav-link">
          <span class="flex-1">Gestion Clients</span>
          @if (failedCount() > 0) {
            <span class="ml-auto px-2 py-0.5 text-xs rounded-full text-white"
                  style="background: var(--danger);">
              {{ failedCount() }}
            </span>
          }
        </a>
        <a routerLink="/helpdesk" routerLinkActive="active" class="nav-link">
          <span class="flex-1">Calcul</span>
        </a>
        @if (isAdmin()) {
          <a routerLink="/admin/users" routerLinkActive="active" class="nav-link">
            <span class="flex-1">Utilisateurs</span>
          </a>
        }
      </nav>

      <!-- User block + Logout -->
      <div class="p-4 border-t" style="border-color: rgba(255,255,255,0.06);">

        <a
          routerLink="/profile"
          routerLinkActive="ring-2 ring-teal-400/30"
          class="flex items-center gap-3 rounded-2xl p-3 transition-all duration-200 group cursor-pointer"
          style="background: rgba(255,255,255,0.05);"
        >
          <!-- Avatar -->
          <div
            class="w-10 h-10 rounded-xl flex items-center justify-center text-white font-bold flex-shrink-0"
            style="background: linear-gradient(135deg, #0ea5e9, #14b8a6);"
          >
            {{ userInitial() }}
          </div>
          <!-- Info -->
          <div class="flex-1 min-w-0">
            <p class="text-sm text-white font-semibold truncate">{{ username() }}</p>
            <p class="text-xs"
               [style]="isAdmin() ? 'color:#14b8a6;' : 'color:rgba(255,255,255,0.4);'">
              {{ isAdmin() ? 'Admin' : 'Utilisateur' }}
            </p>
          </div>
        </a>

        <!-- Logout button -->
        <button (click)="onLogout($event)"
                class="mt-3 w-full flex items-center justify-center p-2 rounded-lg transition-colors"
                style="color: rgba(255,255,255,0.4);"
                onmouseover="this.style.color='#ef4444'; this.style.background='rgba(239,68,68,0.1)'"
                onmouseout="this.style.color='rgba(255,255,255,0.4)'; this.style.background='transparent'"
                title="Déconnexion">
          <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
              d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"/>
          </svg>
        </button>

      </div>

      <!-- Footer -->
      <div class="px-4 pb-4 text-center text-xs"
           style="color: rgba(255,255,255,0.3);">
        <div class="flex items-center justify-center gap-1">
          <span>©</span>
          <span>Developed by</span>
          <span style="color:#14b8a6; font-weight:600;">AW</span>
        </div>
      </div>

    </aside>

    <!-- Main -->
    <main class="flex-1 overflow-y-auto">
      <router-outlet />
    </main>

  </div>
  `
})
export class LayoutComponent implements OnInit, OnDestroy {
  failedCount = signal(0);

  constructor(
    private auth: AuthService,
    private reg: RegularisationService,
    private carteSvc: RegularisationCarteService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.auth.startInactivityWatcher();
    forkJoin([
      this.reg.getFailedRegularisations(),
      this.carteSvc.getFailedRegularisations()
    ]).subscribe({
      next: ([walletFailed, carteFailed]) => {
        const walletCount = walletFailed.filter((f: any) => !f.resolved).length;
        const carteCount  = carteFailed.filter((f: any) => !f.resolved).length;
        this.failedCount.set(walletCount + carteCount);
      },
      error: () => {}
    });
  }

  ngOnDestroy(): void {
    this.auth.stopInactivityWatcher();
  }

  isAdmin     = computed(() => this.auth.isAdmin());
  username    = computed(() => this.auth.currentUser()?.username ?? '');
  userInitial = computed(() => (this.auth.currentUser()?.username ?? 'U')[0].toUpperCase());

  onLogout(e: Event): void {
    e.preventDefault();
    e.stopPropagation();
    this.auth.logout();
  }
}
