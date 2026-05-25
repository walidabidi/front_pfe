import { Component, OnInit, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { UserService } from '../../core/services/user.service';
import { UserResponse, UserRequest, CreateAdminRequest } from '../../core/models/models';

type ModalMode = 'create-user' | 'create-admin' | 'edit';
type ConfirmAction = 'delete' | 'activate' | 'deactivate';
interface Toast { id: number; type: 'success' | 'error' | 'warn'; message: string; }

@Component({
  selector: 'app-users',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
  <!-- Toasts -->
  <div class="fixed top-5 right-5 z-[100] flex flex-col gap-2 pointer-events-none">
    @for (t of toasts(); track t.id) {
      <div class="pointer-events-auto flex items-start gap-3 px-4 py-3 rounded-xl shadow-lg border text-sm font-medium animate-slide-up max-w-sm"
           [ngClass]="{
             'bg-emerald-50 border-emerald-200 text-emerald-700': t.type === 'success',
             'bg-red-50 border-red-200 text-red-700': t.type === 'error',
             'bg-amber-50 border-amber-200 text-amber-700': t.type === 'warn'
           }">
        @if (t.type === 'success') {
          <svg class="w-4 h-4 mt-0.5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
        } @else if (t.type === 'error') {
          <svg class="w-4 h-4 mt-0.5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
        } @else {
          <svg class="w-4 h-4 mt-0.5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
        }
        {{ t.message }}
      </div>
    }
  </div>

  <div class="p-8 animate-fade-in">
    <!-- Header -->
    <div class="mb-6 flex items-start justify-between">
      <div>
        <p class="page-label">Administration</p>
        <h1 class="page-title">Gestion des utilisateurs</h1>
        <p class="text-sm mt-1" style="color:var(--text-muted);">Créer, modifier et gérer les accès</p>
      </div>
      <div class="flex gap-2">
        <button (click)="openCreate('create-admin')" class="btn-secondary text-xs gap-1.5">
          <svg class="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z"/></svg>
          Nouvel admin
        </button>
        <button (click)="openCreate('create-user')" class="btn-primary text-xs gap-1.5">
          <svg class="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4"/></svg>
          Nouvel utilisateur
        </button>
      </div>
    </div>

    <!-- Stats -->
    @if (!loading()) {
      <div class="grid grid-cols-4 gap-3 mb-6">
        <div class="card py-3 px-4 flex items-center gap-3">
          <div class="w-8 h-8 rounded-lg bg-teal-50 flex items-center justify-center flex-shrink-0">
            <svg class="w-4 h-4 text-primary-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z"/></svg>
          </div>
          <div><p class="text-xs text-slate-500">Total</p><p class="text-lg font-bold font-display text-white">{{ users().length }}</p></div>
        </div>
        <div class="card py-3 px-4 flex items-center gap-3">
          <div class="w-8 h-8 rounded-lg bg-accent-500/15 flex items-center justify-center flex-shrink-0">
            <svg class="w-4 h-4 text-accent-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
          </div>
          <div><p class="text-xs text-slate-500">Actifs</p><p class="text-lg font-bold font-display text-accent-400">{{ activeCount() }}</p></div>
        </div>
        <div class="card py-3 px-4 flex items-center gap-3">
          <div class="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0" style="background:var(--surface-200);">
            <svg class="w-4 h-4 text-danger-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636"/></svg>
          </div>
          <div><p class="text-xs text-slate-500">Inactifs</p><p class="text-lg font-bold font-display text-danger-400">{{ inactiveCount() }}</p></div>
        </div>
        <div class="card py-3 px-4 flex items-center gap-3">
          <div class="w-8 h-8 rounded-lg bg-teal-50 flex items-center justify-center flex-shrink-0">
            <svg class="w-4 h-4 text-primary-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z"/></svg>
          </div>
          <div><p class="text-xs text-slate-500">Admins</p><p class="text-lg font-bold font-display text-white">{{ adminCount() }}</p></div>
        </div>
      </div>
    }

    <!-- Toolbar -->
    <div class="card mb-4 py-3 px-4 flex items-center gap-3">
      <div class="relative flex-1">
        <svg class="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/></svg>
        <input type="text" [(ngModel)]="searchText" placeholder="Rechercher par nom, email, prénom..." class="input-field pl-9 py-2"/>
      </div>
      <div class="flex gap-1.5 flex-shrink-0">
        @for (f of statusFilters; track f.value) {
          <button (click)="activeFilter = f.value"
                  class="px-3 py-1.5 rounded-lg text-xs font-semibold transition-all border"
                  [class]="activeFilter === f.value ? 'bg-teal-50 text-teal-600 border-teal-300' : 'bg-slate-100 text-slate-500 border-slate-200 hover:text-slate-500'">
            {{ f.label }}
          </button>
        }
      </div>
    </div>

    <!-- Table -->
    <div class="card p-0 overflow-hidden">
      <div class="overflow-x-auto">
        <table class="w-full">
          <thead class="border-b border-slate-200">
            <tr>
              <th class="table-header text-left">Utilisateur</th>
              <th class="table-header text-left">Nom complet</th>
              <th class="table-header text-left">Email</th>
              <th class="table-header text-left">Téléphone</th>
              <th class="table-header text-left">Rôles</th>
              <th class="table-header text-left">Statut</th>
              <th class="table-header text-left">Créé par</th>
              <th class="table-header text-left">Dernière connexion</th>
              <th class="table-header text-left">Actions</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            @if (loading()) {
              @for (i of [1,2,3,4,5]; track i) {
                <tr>@for (j of [1,2,3,4,5,6,7,8,9]; track j) { <td class="table-cell"><div class="shimmer h-4 rounded w-20"></div></td> }</tr>
              }
            } @else if (filtered().length === 0) {
              <tr>
                <td colspan="9" class="text-center py-16">
                  <svg class="w-10 h-10 text-slate-500 mx-auto mb-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z"/></svg>
                  <p class="text-slate-500 text-sm">Aucun utilisateur trouvé</p>
                </td>
              </tr>
            } @else {
              @for (u of filtered(); track u.id) {
                <tr class="table-row transition-colors">
                  <td class="table-cell">
                    <div class="flex items-center gap-3">
                      <div class="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0" [class]="isUserAdmin(u) ? 'bg-teal-100' : 'bg-slate-200'">
                        <span class="text-sm font-bold" [class]="isUserAdmin(u) ? 'text-teal-600' : 'text-slate-500'">{{ u.username[0].toUpperCase() }}</span>
                      </div>
                      <div>
                        <p class="text-sm font-semibold" style="color:var(--text-primary);">{{ u.username }}</p>
                
                      </div>
                    </div>
                  </td>
                  <td class="table-cell">
                    @if (u.firstName || u.lastName) { <span class="text-sm text-slate-700">{{ u.firstName }} {{ u.lastName }}</span> }
                    @else { <span class="text-slate-500 text-xs">—</span> }
                  </td>
                  <td class="table-cell text-sm text-slate-500">{{ u.email }}</td>
                  <td class="table-cell">
                    @if (u.phoneNumber) { <span class="text-xs font-mono text-slate-500">{{ u.phoneNumber }}</span> }
                    @else { <span class="text-slate-500 text-xs">—</span> }
                  </td>
                  <td class="table-cell">
                    <div class="flex gap-1 flex-wrap">
                      @for (r of u.roles; track r) {
                        <span class="px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wide"
                              [class]="r.includes('ADMIN') ? 'bg-teal-50 text-teal-600 border border-teal-300' : 'bg-slate-200 text-slate-500'">
                          {{ r }}
                        </span>
                      }
                    </div>
                  </td>
                  <td class="table-cell">
                    @if (isActive(u)) {
                      <div class="flex items-center gap-1.5">
                        <span class="w-1.5 h-1.5 rounded-full bg-accent-400 animate-pulse inline-block"></span>
                        <span class="badge-success text-[10px]">Actif</span>
                      </div>
                    } @else { <span class="badge-failed text-[10px]">Inactif</span> }
                  </td>
                  <td class="table-cell">
                    @if (u.createdBy) { <span class="text-xs text-slate-500">{{ u.createdBy.username }}</span> }
                    @else { <span class="text-slate-500 text-xs">—</span> }
                  </td>
                  <td class="table-cell">
                    <div class="flex items-center gap-2">
                   <span 
  [style]="isOnline(u) ? 'background:var(--brand-teal);' : 'background:var(--surface-300);'" 
  class="w-2 h-2 rounded-full flex-shrink-0"
  [class.animate-pulse]="isOnline(u)"
  [title]="isOnline(u) ? 'En ligne' : 'Hors ligne'">
</span>
                      <div>
                        @if (u.lastLoginAt) {
                          <p class="text-xs text-slate-500 font-mono">{{ formatLoginDate(u.lastLoginAt) }}</p>
                          <p class="text-[10px] text-slate-500">{{ timeAgo(u.lastLoginAt) }}</p>
                        } @else {
                          <span class="text-slate-500 text-xs">Jamais</span>
                        }
                      </div>
                    </div>
                  </td>
                  <td class="table-cell">
                    <div class="flex gap-1 items-center">
                      <button (click)="openEdit(u)" class="p-1.5 rounded-lg text-slate-500 hover:text-primary-400 hover:bg-teal-50 transition-all" title="Modifier">
                        <svg class="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"/></svg>
                      </button>
                      @if (!isUserAdmin(u)) {
                        <button (click)="askToggleStatus(u)"
                                class="p-1.5 rounded-lg transition-all"
                                [class]="isActive(u) ? 'text-warn-400/60 hover:text-warn-400 hover:bg-warn-500/10' : 'text-accent-400/60 hover:text-accent-400 hover:bg-accent-500/10'"
                                [title]="isActive(u) ? 'Désactiver' : 'Activer'">
                          <svg class="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            @if (isActive(u)) { <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636"/> }
                            @else { <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/> }
                          </svg>
                        </button>
                        <button (click)="askDelete(u)" class="p-1.5 rounded-lg text-danger-400/40 hover:text-danger-400 hover:bg-danger-500/10 transition-all" title="Supprimer">
                          <svg class="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg>
                        </button>
                      }
                    </div>
                  </td>
                </tr>
              }
            }
          </tbody>
        </table>
      </div>
      @if (!loading() && filtered().length > 0) {
        <div class="px-4 py-2.5 border-t border-slate-200 flex items-center justify-between">
          <p class="text-xs text-slate-500">{{ filtered().length }} utilisateur{{ filtered().length > 1 ? 's' : '' }}</p>
          <button (click)="loadUsers()" class="text-xs text-slate-500 hover:text-primary-400 transition-colors flex items-center gap-1">
            <svg class="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"/></svg>
            Actualiser
          </button>
        </div>
      }
    </div>

    <!-- ══ MODAL Créer / Modifier ══ -->
    @if (showModal()) {
      <div class="fixed inset-0 bg-black/75 backdrop-blur-sm flex items-center justify-center z-50 p-4" (click)="closeModal()">
        <div class="card w-full max-w-lg animate-slide-up" (click)="$event.stopPropagation()">
          <div class="flex items-center justify-between mb-6">
            <div>
              <h2 class="text-lg font-bold font-display text-white">
                @if (modalMode() === 'create-user')  { Créer un utilisateur }
                @if (modalMode() === 'create-admin') { Créer un administrateur }
                @if (modalMode() === 'edit')         { Modifier l'utilisateur }
              </h2>
              <p class="text-xs mt-0.5" style="color:var(--text-muted);">
                @if (modalMode() === 'create-user')  { Rôle USER attribué automatiquement }
                @if (modalMode() === 'create-admin') { Rôle ADMIN attribué automatiquement }
                @if (modalMode() === 'edit')         { Modification des informations }
              </p>
            </div>
            <button (click)="closeModal()" class="text-slate-500 hover:text-white transition-colors p-1">
              <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/></svg>
            </button>
          </div>

          @if (formError()) {
            <div class="mb-4 px-3 py-2.5 rounded-xl bg-danger-500/10 border border-danger-500/20 text-danger-400 text-xs flex items-start gap-2">
              <svg class="w-4 h-4 mt-0.5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
              {{ formError() }}
            </div>
          }

          <div class="space-y-4">
            <div class="grid grid-cols-2 gap-3">
              <div>
                <label class="block text-xs font-semibold uppercase tracking-wider mb-1.5" style="color:var(--text-secondary);">Nom d'utilisateur *</label>
                <input type="text" [(ngModel)]="form.username" class="input-field" placeholder="john.doe" [disabled]="modalMode() === 'edit'"/>
              </div>
              <div>
                <label class="block text-xs font-semibold uppercase tracking-wider mb-1.5" style="color:var(--text-secondary);">Email *</label>
                <input type="email" [(ngModel)]="form.email" class="input-field" placeholder="john@example.com"/>
              </div>
            </div>
            <div class="grid grid-cols-2 gap-3">
              <div>
                <label class="block text-xs font-semibold uppercase tracking-wider mb-1.5" style="color:var(--text-secondary);">Prénom</label>
                <input type="text" [(ngModel)]="form.firstName" class="input-field" placeholder="John"/>
              </div>
              <div>
                <label class="block text-xs font-semibold uppercase tracking-wider mb-1.5" style="color:var(--text-secondary);">Nom</label>
                <input type="text" [(ngModel)]="form.lastName" class="input-field" placeholder="Doe"/>
              </div>
            </div>
            <div class="grid grid-cols-2 gap-3">
              <div>
                <label class="block text-xs font-semibold uppercase tracking-wider mb-1.5" style="color:var(--text-secondary);">Téléphone</label>
                <input type="tel" [(ngModel)]="form.phoneNumber" class="input-field" placeholder="+216 xx xxx xxx"/>
              </div>
              <div>
                <label class="block text-xs font-semibold uppercase tracking-wider mb-1.5" style="color:var(--text-secondary);">
                  Mot de passe {{ modalMode() === 'edit' ? '(laisser vide)' : '*' }}
                </label>
                <div class="relative">
                  <input [type]="showPassword ? 'text' : 'password'" [(ngModel)]="form.password" class="input-field pr-9" placeholder="••••••••"/>
                  <button type="button" (click)="showPassword = !showPassword" class="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-500 transition-colors">
                    @if (showPassword) {
                      <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21"/></svg>
                    } @else {
                      <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"/></svg>
                    }
                  </button>
                </div>
              </div>
            </div>
            @if (modalMode() === 'edit') {
              <div>
                <label class="block text-xs font-semibold text-slate-500 mb-2 uppercase tracking-wider">Rôles</label>
                <div class="flex gap-3">
                  @for (role of availableRoles; track role) {
                    <label class="flex items-center gap-2 cursor-pointer px-3 py-2 rounded-lg border transition-all"
                           [class]="form.roles.includes(role) ? 'border-teal-300 bg-teal-50' : 'border-slate-200 bg-slate-100'">
                      <input type="checkbox" [checked]="form.roles.includes(role)" (change)="toggleRole(role)" class="sr-only"/>
                      <div class="w-3.5 h-3.5 rounded flex items-center justify-center transition-all"
                           [class]="form.roles.includes(role) ? 'bg-primary-500' : 'bg-slate-200 border border-surface-600'">
                        @if (form.roles.includes(role)) { <svg class="w-2.5 h-2.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="3" d="M5 13l4 4L19 7"/></svg> }
                      </div>
                      <span class="text-sm font-medium" [class]="form.roles.includes(role) ? 'text-teal-600' : 'text-slate-500'">{{ role }}</span>
                    </label>
                  }
                </div>
              </div>
              <div class="flex items-center justify-between p-3 rounded-xl" style="background:var(--surface-50);border:1px solid var(--card-border);">
                <div>
                  <p class="text-sm font-medium" style="color:var(--text-primary);">Compte actif</p>
                  <p class="text-xs text-slate-500">L'utilisateur peut se connecter</p>
                </div>
                <button (click)="form.active = !form.active" class="relative w-11 h-6 rounded-full transition-all duration-300" [class]="form.active ? 'bg-accent-500' : 'bg-slate-200'">
                  <span class="absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-all duration-300" [class]="form.active ? 'translate-x-5' : 'translate-x-0'"></span>
                </button>
              </div>
            }
          </div>

          <div class="flex gap-3 mt-6">
            <button (click)="saveUser()" [disabled]="saving()" class="btn-primary flex-1 justify-center">
              @if (saving()) {
                <svg class="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24"><circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"/><path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/></svg>
                Enregistrement...
              } @else {
                @if (modalMode() === 'create-user')  { Créer l'utilisateur }
                @if (modalMode() === 'create-admin') { Créer l'administrateur }
                @if (modalMode() === 'edit')         { Enregistrer les modifications }
              }
            </button>
            <button (click)="closeModal()" class="btn-secondary">Annuler</button>
          </div>
        </div>
      </div>
    }

    <!-- ══ MODAL Confirmation ══ -->
    @if (confirmTarget()) {
      <div class="fixed inset-0 bg-black/75 backdrop-blur-sm flex items-center justify-center z-50 p-4">
        <div class="card w-full max-w-sm animate-slide-up text-center">
          <div class="w-14 h-14 rounded-full flex items-center justify-center mx-auto mb-4"
               [class]="confirmAction() === 'delete' ? 'bg-danger-500/15' : confirmAction() === 'deactivate' ? 'bg-warn-500/15' : 'bg-accent-500/15'">
            @if (confirmAction() === 'delete') {
              <svg class="w-7 h-7 text-danger-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg>
            } @else if (confirmAction() === 'deactivate') {
              <svg class="w-7 h-7 text-warn-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636"/></svg>
            } @else {
              <svg class="w-7 h-7 text-accent-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
            }
          </div>
          <h3 class="text-base font-bold font-display mb-2">
            @if (confirmAction() === 'delete')     { Supprimer l'utilisateur ? }
            @if (confirmAction() === 'deactivate') { Désactiver l'utilisateur ? }
            @if (confirmAction() === 'activate')   { Activer l'utilisateur ? }
          </h3>
          <p class="text-sm text-slate-500 mb-6">
            @if (confirmAction() === 'delete') { Vous allez supprimer définitivement <span class="font-semibold" style="color:var(--brand-navy);">{{ confirmTarget()!.username }}</span>. Cette action est irréversible. }
            @else if (confirmAction() === 'deactivate') { <span class="font-semibold" style="color:var(--brand-navy);">{{ confirmTarget()!.username }}</span> ne pourra plus se connecter. }
            @else { <span class="font-semibold" style="color:var(--brand-navy);">{{ confirmTarget()!.username }}</span> pourra à nouveau se connecter. }
          </p>
          <div class="flex gap-3">
            <button (click)="executeConfirm()" [disabled]="saving()"
                    class="flex-1 justify-center font-semibold text-sm px-4 py-2.5 rounded-xl transition-all flex items-center gap-2"
                    [class]="confirmAction() === 'delete' ? 'bg-danger-500 hover:bg-danger-600 text-white' : confirmAction() === 'deactivate' ? 'bg-warn-500 hover:bg-warn-600 text-white' : 'bg-accent-500 hover:bg-accent-600 text-white'">
              @if (saving()) { <svg class="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24"><circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"/><path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/></svg> }
              @if (confirmAction() === 'delete')     { Supprimer }
              @if (confirmAction() === 'deactivate') { Désactiver }
              @if (confirmAction() === 'activate')   { Activer }
            </button>
            <button (click)="cancelConfirm()" class="btn-secondary flex-1">Annuler</button>
          </div>
        </div>
      </div>
    }
  </div>
  `
})
export class UsersComponent implements OnInit {
  users         = signal<UserResponse[]>([]);
  loading       = signal(false);
  showModal     = signal(false);
  modalMode     = signal<ModalMode>('create-user');
  editUser      = signal<UserResponse | null>(null);
  saving        = signal(false);
  formError     = signal('');
  toasts        = signal<Toast[]>([]);
  confirmTarget = signal<UserResponse | null>(null);
  confirmAction = signal<ConfirmAction>('delete');

  searchText   = '';
  activeFilter: 'all' | 'active' | 'inactive' | 'admin' = 'all';
  statusFilters = [
    { value: 'all'      as const, label: 'Tous'     },
    { value: 'active'   as const, label: 'Actifs'   },
    { value: 'inactive' as const, label: 'Inactifs' },
    { value: 'admin'    as const, label: 'Admins'   },
  ];
  form: any      = this.emptyForm();
  availableRoles = ['USER', 'ADMIN'];
  showPassword   = false;
  private tid    = 0;

  activeCount   = () => this.users().filter(u => this.isActive(u)).length;
  inactiveCount = () => this.users().filter(u => !this.isActive(u)).length;
  adminCount    = () => this.users().filter(u => this.isUserAdmin(u)).length;

  // ✅ FIX 1 : null/undefined = actif, seulement false explicite = inactif
  isActive    = (u: UserResponse) => u.active !== false;

  // ✅ FIX 2 : gérer les deux formats "ADMIN" et "ROLE_ADMIN"
  isUserAdmin = (u: UserResponse) => u.roles?.some(r => r === 'ADMIN' || r === 'ROLE_ADMIN') ?? false;

  filtered = () => {
    let list = this.users();
    if (this.activeFilter === 'active')   list = list.filter(u =>  this.isActive(u));
    if (this.activeFilter === 'inactive') list = list.filter(u => !this.isActive(u));
    if (this.activeFilter === 'admin')    list = list.filter(u =>  this.isUserAdmin(u));
    const q = this.searchText.trim().toLowerCase();
    if (q) list = list.filter(u =>
      u.username?.toLowerCase().includes(q) || u.email?.toLowerCase().includes(q) ||
      u.firstName?.toLowerCase().includes(q) || u.lastName?.toLowerCase().includes(q)
    );
    return list;
  };

  constructor(private svc: UserService) {}
  ngOnInit() { this.loadUsers(); }

  loadUsers() {
    this.loading.set(true);
    this.svc.getUsers().subscribe({
      next: d  => { this.users.set(d); this.loading.set(false); },
      error: () => this.loading.set(false)
    });
  }

  private emptyForm() {
    return { username: '', email: '', password: '', firstName: '', lastName: '', phoneNumber: '', roles: ['USER'], active: true };
  }

  openCreate(mode: ModalMode) {
    this.modalMode.set(mode); this.editUser.set(null);
    this.form = this.emptyForm(); this.formError.set(''); this.showPassword = false; this.showModal.set(true);
  }

  openEdit(u: UserResponse) {
    this.modalMode.set('edit'); this.editUser.set(u);
    this.form = { username: u.username, email: u.email, password: '', firstName: u.firstName ?? '', lastName: u.lastName ?? '', phoneNumber: u.phoneNumber ?? '', roles: [...(u.roles ?? [])], active: this.isActive(u) };
    this.formError.set(''); this.showPassword = false; this.showModal.set(true);
  }

  closeModal() { this.showModal.set(false); }

  toggleRole(role: string) {
    const idx = this.form.roles.indexOf(role);
    if (idx >= 0) this.form.roles.splice(idx, 1); else this.form.roles.push(role);
  }

  saveUser() {
    if (!this.form.username?.trim() || !this.form.email?.trim()) { this.formError.set("Nom d'utilisateur et email sont requis."); return; }
    this.saving.set(true); this.formError.set('');
    const mode = this.modalMode();
    let obs$: any;
    if (mode === 'edit') {
      // ✅ FIX 3 : username obligatoire dans le body (backend @NotBlank)
      const req: any = {
        username: this.editUser()!.username,
        email: this.form.email,
        firstName: this.form.firstName,
        lastName: this.form.lastName,
        phoneNumber: this.form.phoneNumber,
        roles: this.form.roles,
        active: this.form.active
      };
      if (this.form.password?.trim()) req.password = this.form.password;
      obs$ = this.svc.updateUser(this.editUser()!.id, req);
    } else if (mode === 'create-admin') {
      if (!this.form.password?.trim()) { this.formError.set('Le mot de passe est requis.'); this.saving.set(false); return; }
      obs$ = this.svc.createAdmin({ username: this.form.username, email: this.form.email, password: this.form.password, firstName: this.form.firstName, lastName: this.form.lastName, phoneNumber: this.form.phoneNumber });
    } else {
      if (!this.form.password?.trim()) { this.formError.set('Le mot de passe est requis.'); this.saving.set(false); return; }
      obs$ = this.svc.createUser({ username: this.form.username, email: this.form.email, password: this.form.password, firstName: this.form.firstName, lastName: this.form.lastName, phoneNumber: this.form.phoneNumber, roles: ['USER'] });
    }
    const msgs: Record<ModalMode, string> = { 'create-user': 'Utilisateur créé avec succès.', 'create-admin': 'Administrateur créé avec succès.', 'edit': 'Modifications enregistrées.' };
    obs$.subscribe({
      next: () => { this.closeModal(); this.loadUsers(); this.saving.set(false); this.toast('success', msgs[mode]); },
      error: (e: any) => { this.formError.set(e?.error?.message ?? 'Une erreur est survenue.'); this.saving.set(false); }
    });
  }

  askToggleStatus(u: UserResponse) { this.confirmTarget.set(u); this.confirmAction.set(this.isActive(u) ? 'deactivate' : 'activate'); }
  askDelete(u: UserResponse)       { this.confirmTarget.set(u); this.confirmAction.set('delete'); }
  cancelConfirm()                  { this.confirmTarget.set(null); }

  executeConfirm() {
    const u = this.confirmTarget(); if (!u) return;
    const action = this.confirmAction(); this.saving.set(true);
    const obs$ = action === 'delete' ? this.svc.deleteUser(u.id) : action === 'activate' ? this.svc.activateUser(u.id) : this.svc.deactivateUser(u.id);
    const msgs:  Record<ConfirmAction, string>        = { delete: `${u.username} supprimé.`, activate: `${u.username} activé.`, deactivate: `${u.username} désactivé.` };
    const types: Record<ConfirmAction, Toast['type']> = { delete: 'error', activate: 'success', deactivate: 'warn' };
    obs$.subscribe({
      next:  () => { this.cancelConfirm(); this.loadUsers(); this.saving.set(false); this.toast(types[action], msgs[action]); },
      error: (e: any) => { this.saving.set(false); this.toast('error', e?.error?.message ?? 'Une erreur est survenue.'); }
    });
  }

  private toast(type: Toast['type'], message: string) {
    const id = ++this.tid;
    this.toasts.update(t => [...t, { id, type, message }]);
    setTimeout(() => this.toasts.update(t => t.filter(x => x.id !== id)), 3500);
  }

  formatDate(d: string): string {
    if (!d) return '—';
    return new Date(d).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: '2-digit' });
  }

  formatLoginDate(d: string): string {
    if (!d) return '—';
    const date = new Date(new Date(d).getTime() + 60 * 60 * 1000);
    return date.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: '2-digit' })
      + ' ' + date.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  }

  timeAgo(d: string): string {
    if (!d) return '';
    const diff = Date.now() - new Date(d).getTime();
    const min  = Math.floor(diff / 60000);
    const h    = Math.floor(min / 60);
    const days = Math.floor(h / 24);
    if (min < 1)   return "À l'instant";
    if (min < 60)  return `Il y a ${min} min`;
    if (h < 24)    return `Il y a ${h}h`;
    if (days < 7)  return `Il y a ${days}j`;
    return `Il y a ${Math.floor(days/7)}sem`;
  }

  isOnline(u: UserResponse): boolean {
    if (!u.lastLoginAt) return false;
    const diff = Date.now() - new Date(u.lastLoginAt).getTime();
    return diff < 15 * 60 * 1000;
  }
}
