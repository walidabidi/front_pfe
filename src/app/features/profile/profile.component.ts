import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { UserService } from '../../core/services/user.service';
import { AuthService } from '../../core/services/auth.service';
import { UserResponse } from '../../core/models/models';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
  <div class="p-8 animate-fade-in max-w-3xl mx-auto">
    <div class="mb-8">
      <p class="page-label">Compte</p>
      <h1 class="page-title">Mon profil</h1>
      <p class="text-sm mt-1" style="color:var(--text-muted);">Gérez vos informations personnelles</p>
    </div>

    @if (loading()) {
      <div class="space-y-4">
        @for (i of [1,2,3]; track i) {
          <div class="card shimmer h-24 rounded-2xl"></div>
        }
      </div>
    } @else if (profile()) {
      <!-- Profile header card -->
      <div class="card mb-6 relative overflow-hidden">
        <div class="absolute top-0 right-0 w-64 h-64 rounded-full opacity-5"
             style="background: radial-gradient(circle, #3b82f6, transparent); transform: translate(30%, -30%)"></div>
        <div class="flex items-center gap-6">
          <div class="w-20 h-20 rounded-2xl bg-gradient-to-br from-teal-600 to-teal-800 flex items-center justify-center shadow-glow flex-shrink-0">
            <span class="text-3xl font-bold text-white">{{ initial() }}</span>
          </div>
          <div class="flex-1">
            <div class="flex items-center gap-3 mb-1">
              <h2 class="text-xl font-bold" style="font-family:'Outfit',sans-serif;color:var(--text-primary);">{{ profile()!.username }}</h2>
              @for (r of profile()!.roles; track r) {
                <span class="px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wide"
                      [class]="r.includes('ADMIN') ? 'badge-info' : 'px-2 py-0.5 rounded-md text-[10px] font-bold uppercase bg-slate-100 text-slate-500'">
                  {{ r.replace('ROLE_', '') }}
                </span>
              }
            </div>
            <p class="text-sm" style="color:var(--text-muted);">{{ profile()!.email }}</p>
            @if (profile()!.lastLoginAt) {
              <p class="text-xs mt-1" style="color:var(--text-muted);">
                Dernière connexion : {{ formatDateTime(profile()!.lastLoginAt) }}
              </p>
            }
          </div>
          <div class="text-right">
            <div class="flex items-center gap-2 justify-end mb-1">
              @if (isActive()) {
                <span class="w-2 h-2 rounded-full bg-accent-400 animate-pulse inline-block"></span>
                <span class="text-xs font-medium" style="color:var(--brand-teal);">Compte actif</span>
              } @else {
                <span class="text-xs text-danger-400 font-medium">Compte inactif</span>
              }
            </div>
            @if (profile()!.createdAt) {
              <p class="text-xs text-slate-500">
                Membre depuis {{ formatDateShort(profile()!.createdAt) }}
              </p>
            }
          </div>
        </div>
      </div>

      <!-- Edit form -->
      <div class="card">
        <div class="flex items-center justify-between mb-6">
          <h3 class="text-base font-bold font-display text-white">Informations personnelles</h3>
          @if (saveSuccess()) {
            <div class="flex items-center gap-1.5 text-accent-400 text-xs font-medium">
              <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/>
              </svg>
              Modifications enregistrées !
            </div>
          }
        </div>

        @if (formError()) {
          <div class="mb-4 px-3 py-2.5 rounded-xl bg-danger-500/10 border border-danger-500/20 text-danger-400 text-xs">
            {{ formError() }}
          </div>
        }

        <div class="space-y-5">

          <!-- ── Champs désactivés (lecture seule temporairement) ── -->
          <div class="grid grid-cols-2 gap-4">
            <div>
              <label class="block text-xs font-semibold mb-1.5 uppercase tracking-wider"
                     style="color:var(--text-muted); opacity:0.5;">Prénom</label>
              <input type="text" [(ngModel)]="form.firstName" class="input-field"
                     placeholder="John" disabled
                     style="opacity:0.4; cursor:not-allowed; background:var(--bg-card,#f1f5f9);"/>
            </div>
            <div>
              <label class="block text-xs font-semibold mb-1.5 uppercase tracking-wider"
                     style="color:var(--text-muted); opacity:0.5;">Nom</label>
              <input type="text" [(ngModel)]="form.lastName" class="input-field"
                     placeholder="Doe" disabled
                     style="opacity:0.4; cursor:not-allowed; background:var(--bg-card,#f1f5f9);"/>
            </div>
          </div>

          <div>
            <label class="block text-xs font-semibold mb-1.5 uppercase tracking-wider"
                   style="color:var(--text-muted); opacity:0.5;">Adresse email</label>
            <input type="email" [(ngModel)]="form.email" class="input-field"
                   placeholder="john@example.com" disabled
                   style="opacity:0.4; cursor:not-allowed; background:var(--bg-card,#f1f5f9);"/>
          </div>

          <div>
            <label class="block text-xs font-semibold mb-1.5 uppercase tracking-wider"
                   style="color:var(--text-muted); opacity:0.5;">Téléphone</label>
            <input type="tel" [(ngModel)]="form.phoneNumber" class="input-field"
                   placeholder="+216 xx xxx xxx" disabled
                   style="opacity:0.4; cursor:not-allowed; background:var(--bg-card,#f1f5f9);"/>
          </div>

          <hr class="border-slate-200"/>

          <!-- ── Section mot de passe — active ── -->
          <div>
            <p class="text-xs font-semibold text-slate-500 mb-3 uppercase tracking-wider">Changer le mot de passe</p>
            <div class="grid grid-cols-2 gap-4">
              <div>
                <label class="block text-xs text-slate-500 mb-1.5">Nouveau mot de passe</label>
                <input type="password" [(ngModel)]="form.password" class="input-field" placeholder="••••••••"/>
              </div>
              <div>
                <label class="block text-xs text-slate-500 mb-1.5">Confirmer</label>
                <input type="password" [(ngModel)]="form.confirmPassword" class="input-field" placeholder="••••••••"/>
              </div>
            </div>
            <p class="text-xs text-slate-500 mt-2">Laissez vide pour ne pas modifier le mot de passe</p>
          </div>
        </div>

        <div class="flex gap-3 mt-6">
          <button (click)="saveProfile()" [disabled]="saving()" class="btn-primary">
            @if (saving()) {
              <svg class="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"/>
                <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
              </svg>
              Enregistrement...
            } @else {
              <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"/>
              </svg>
              Enregistrer les modifications
            }
          </button>
          <button (click)="resetForm()" class="btn-secondary">Annuler</button>
        </div>
      </div>

      <!-- Account info readonly -->
      <div class="card mt-6">
        <h3 class="text-base font-bold font-display mb-4">Informations du compte</h3>
        <div class="grid grid-cols-2 gap-4">
          <div class="p-3 rounded-xl bg-slate-100">
            <p class="text-xs text-slate-500 mb-1">Nom d'utilisateur</p>
            <p class="text-sm font-mono text-slate-500">{{ profile()!.username }}</p>
          </div>

          @if (profile()!.createdBy) {
            <div class="p-3 rounded-xl bg-slate-100">
              <p class="text-xs text-slate-500 mb-1">Créé par</p>
              <p class="text-sm text-slate-500">{{ profile()!.createdBy!.username }}</p>
            </div>
          }
          <div class="p-3 rounded-xl bg-slate-100">
            <p class="text-xs text-slate-500 mb-1">Date de création</p>
            <p class="text-sm font-mono text-slate-500">{{ formatDateTime(profile()!.createdAt) }}</p>
          </div>
        </div>
      </div>
    }
  </div>
  `
})
export class ProfileComponent implements OnInit {
  profile = signal<UserResponse | null>(null);
  loading = signal(true);
  saving = signal(false);
  formError = signal('');
  saveSuccess = signal(false);

  form: any = { firstName: '', lastName: '', email: '', phoneNumber: '', password: '', confirmPassword: '' };

  isActive = () => this.profile()?.active ?? this.profile()?.enabled ?? false;
  initial = () => (this.profile()?.username ?? 'U')[0].toUpperCase();

  constructor(private svc: UserService, private auth: AuthService) {}

  ngOnInit() {
    this.svc.getMyProfile().subscribe({
      next: p => { this.profile.set(p); this.resetForm(); this.loading.set(false); },
      error: () => this.loading.set(false)
    });
  }

  resetForm() {
    const p = this.profile();
    if (!p) return;
    this.form = {
      firstName: p.firstName ?? '',
      lastName: p.lastName ?? '',
      email: p.email ?? '',
      phoneNumber: p.phoneNumber ?? '',
      password: '',
      confirmPassword: ''
    };
  }

  saveProfile() {
    if (this.form.password && this.form.password !== this.form.confirmPassword) {
      this.formError.set('Les mots de passe ne correspondent pas');
      return;
    }
    this.saving.set(true);
    this.formError.set('');
    this.saveSuccess.set(false);

    const req: any = {
      username: this.profile()!.username,
      email: this.form.email,
      firstName: this.form.firstName,
      lastName: this.form.lastName,
      phoneNumber: this.form.phoneNumber
    };
    if (this.form.password) req.password = this.form.password;

    this.svc.updateMyProfile(req).subscribe({
      next: updated => {
        this.profile.set(updated);
        this.form.password = '';
        this.form.confirmPassword = '';
        this.saving.set(false);
        this.saveSuccess.set(true);
        setTimeout(() => this.saveSuccess.set(false), 3000);
      },
      error: (e: any) => {
        this.formError.set(e?.error?.message ?? 'Erreur lors de la mise à jour');
        this.saving.set(false);
      }
    });
  }

  formatDateShort(d: string): string {
    if (!d) return '—';
    return new Date(d).toLocaleDateString('fr-FR', { day: '2-digit', month: 'long', year: 'numeric' });
  }

  formatDateTime(d: string): string {
    if (!d) return '—';
    return new Date(d).toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', year: '2-digit', hour: '2-digit', minute: '2-digit' });
  }
}
