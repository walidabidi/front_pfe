import { Component, OnInit, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { RegularisationService } from '../../core/services/regularisation.service';
import { RegularisationCarteService } from '../../core/services/regularisation-carte.service';
import { RegularisationVirementService } from '../../core/services/regularisation-virement.service';
import { AuthService } from '../../core/services/auth.service';
import { UserService } from '../../core/services/user.service';
import { DashboardStatsResponse, UserActivityStats } from '../../core/models/models';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink, FormsModule],
  template: `
  <div class="p-6 animate-fade-in" style="max-width:1400px;">

    <!-- ═══ Header ═══ -->
    <div class="mb-8 flex items-start justify-between">
      <div>
        <p class="page-label">Gestion des véhicules assurés</p>
        <h1 class="page-title">Voiture</h1>
        <p class="text-sm mt-1" style="color:var(--text-muted);">{{ today() }}</p>
      </div>
      <div class="flex gap-2">
        <button (click)="openModal('post')" class="btn-primary text-xs">
          <svg class="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4"/>
          </svg>
          Ajouter une voiture
        </button>
      </div>
    </div>

    <!-- ═══ KPI CARDS ═══ -->
    <div class="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">

      <div class="card group relative overflow-hidden" style="border-top:2px solid var(--brand-teal);">
        <div class="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500"
             style="background:radial-gradient(ellipse at top right, rgba(26,143,160,0.06), transparent 70%);"></div>
        <div class="flex items-center gap-2 mb-3">
          <div class="w-8 h-8 rounded-xl flex items-center justify-center" style="background:rgba(26,143,160,0.12);">
            <svg style="width:16px;height:16px;color:var(--brand-teal);" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                    d="M9 17a2 2 0 11-4 0 2 2 0 014 0zM19 17a2 2 0 11-4 0 2 2 0 014 0z"/>
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                    d="M13 16V6a1 1 0 00-1-1H4a1 1 0 00-1 1v10l2 .001M13 16H9m4 0h3m0 0h2l1-4-4-1-1-4H9L7 9l-2 1"/>
            </svg>
          </div>
          <span class="text-[11px] font-semibold uppercase tracking-widest" style="color:var(--text-muted);">Total véhicules</span>
        </div>
        <p class="text-4xl font-black" style="font-family:'Outfit',sans-serif;color:var(--text-primary);letter-spacing:-1px;">
          {{ voitures().length | number }}
        </p>
        <p class="text-[10px] mt-2" style="color:var(--text-muted);">Tous les véhicules enregistrés</p>
      </div>

      <div class="card group relative overflow-hidden" style="border-top:2px solid #10b981;">
        <div class="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500"
             style="background:radial-gradient(ellipse at top right, rgba(16,185,129,0.06), transparent 70%);"></div>
        <div class="flex items-center gap-2 mb-3">
          <div class="w-8 h-8 rounded-xl flex items-center justify-center" style="background:rgba(16,185,129,0.12);">
            <svg style="width:16px;height:16px;color:#10b981;" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/>
            </svg>
          </div>
          <span class="text-[11px] font-semibold uppercase tracking-widest" style="color:var(--text-muted);">Assurés actifs</span>
        </div>
        <p class="text-4xl font-black" style="font-family:'Outfit',sans-serif;color:#10b981;letter-spacing:-1px;">
          {{ activeCount() | number }}
        </p>
        <div class="mt-2 flex items-center gap-2">
          <div class="flex-1 h-1.5 rounded-full overflow-hidden" style="background:var(--surface-200);">
            <div class="h-full rounded-full transition-all duration-1000"
                 style="background:linear-gradient(90deg,#10b981,#34d399);"
                 [style.width.%]="activeRate()"></div>
          </div>
          <span class="text-xs font-bold font-mono" style="color:#10b981;">{{ activeRate() | number:'1.0-1' }}%</span>
        </div>
      </div>

      <div class="card group relative overflow-hidden" style="border-top:2px solid #6366f1;">
        <div class="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500"
             style="background:radial-gradient(ellipse at top right, rgba(99,102,241,0.06), transparent 70%);"></div>
        <div class="flex items-center gap-2 mb-3">
          <div class="w-8 h-8 rounded-xl flex items-center justify-center" style="background:rgba(99,102,241,0.1);">
            <svg style="width:16px;height:16px;color:#6366f1;" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                    d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/>
            </svg>
          </div>
          <span class="text-[11px] font-semibold uppercase tracking-widest" style="color:var(--text-muted);">Prime moy.</span>
        </div>
        <p class="text-4xl font-black" style="font-family:'Outfit',sans-serif;color:#6366f1;letter-spacing:-1px;">
          {{ avgPrime() | number:'1.0-0' }}
        </p>
        <p class="text-[10px] mt-2" style="color:var(--text-muted);">DT / véhicule</p>
      </div>

      <div class="card group relative overflow-hidden" style="border-top:2px solid #ef4444;">
        <div class="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500"
             style="background:radial-gradient(ellipse at top right, rgba(239,68,68,0.06), transparent 70%);"></div>
        <div class="flex items-center gap-2 mb-3">
          <div class="w-8 h-8 rounded-xl flex items-center justify-center" style="background:rgba(239,68,68,0.1);">
            <svg style="width:16px;height:16px;color:#ef4444;" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                    d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"/>
            </svg>
          </div>
          <span class="text-[11px] font-semibold uppercase tracking-widest" style="color:var(--text-muted);">Expirent bientôt</span>
        </div>
        <p class="text-4xl font-black" style="font-family:'Outfit',sans-serif;color:#ef4444;letter-spacing:-1px;">
          {{ expiringCount() | number }}
        </p>
        <p class="text-[10px] mt-2" style="color:rgba(239,68,68,0.7);">Dans les 30 prochains jours</p>
      </div>
    </div>

    <!-- ═══ Toolbar : recherche + filtre ═══ -->
    <div class="card mb-4 flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
      <div class="flex gap-2 flex-1 w-full">
        <div class="relative flex-1">
          <svg class="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4" style="color:var(--text-muted);"
               fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                  d="M21 21l-4.35-4.35M17 11A6 6 0 115 11a6 6 0 0112 0z"/>
          </svg>
          <input
            [(ngModel)]="searchQuery"
            placeholder="Matricule, CIN client, marque…"
            class="w-full pl-9 pr-4 py-2 text-sm rounded-xl outline-none"
            style="background:var(--surface-100);border:1px solid var(--card-border);color:var(--text-primary);"
          />
        </div>
        <select [(ngModel)]="filterStatus"
                class="text-sm px-3 py-2 rounded-xl outline-none"
                style="background:var(--surface-100);border:1px solid var(--card-border);color:var(--text-primary);">
          <option value="all">Tous</option>
          <option value="active">Actifs</option>
          <option value="expiring">Expirent bientôt</option>
          <option value="expired">Expirés</option>
        </select>
      </div>
      <div class="flex gap-2 text-xs">
        <button (click)="openCalcModal()" class="btn-secondary gap-1.5">
          <svg class="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                  d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 13h.01M13 13h.01M13 17h.01M17 13h.01M5 3h14a2 2 0 012 2v14a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2z"/>
          </svg>
          Calculer prime
        </button>
        <button (click)="openFindModal()" class="btn-secondary gap-1.5">
          <svg class="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                  d="M21 21l-4.35-4.35M17 11A6 6 0 115 11a6 6 0 0112 0z"/>
          </svg>
          Trouver par ID
        </button>
      </div>
    </div>

    <!-- ═══ Tableau des voitures ═══ -->
    <div class="card mb-6">
      <div class="flex items-center justify-between mb-4">
        <h3 class="text-sm font-bold" style="color:var(--text-primary);font-family:'Outfit',sans-serif;">
          Liste des véhicules
          <span class="ml-2 text-[11px] font-normal px-2 py-0.5 rounded-full"
                style="background:var(--surface-200);color:var(--text-muted);">
            {{ filteredVoitures().length }} résultat(s)
          </span>
        </h3>
      </div>

      <div class="rounded-xl overflow-hidden" style="border:1px solid var(--card-border);">
        <div style="overflow-x:auto;">
          <table class="w-full text-sm" style="min-width:800px;">
            <thead>
              <tr style="background:var(--surface-200);">
                <th class="text-left px-4 py-3 text-[11px] font-semibold uppercase tracking-wider" style="color:var(--text-muted);">Matricule</th>
                <th class="text-left px-4 py-3 text-[11px] font-semibold uppercase tracking-wider" style="color:var(--text-muted);">Marque / Modèle</th>
                <th class="text-left px-4 py-3 text-[11px] font-semibold uppercase tracking-wider" style="color:var(--text-muted);">Client (CIN)</th>
                <th class="text-center px-4 py-3 text-[11px] font-semibold uppercase tracking-wider" style="color:var(--text-muted);">Puissance</th>
                <th class="text-center px-4 py-3 text-[11px] font-semibold uppercase tracking-wider" style="color:var(--text-muted);">Prime (DT)</th>
                <th class="text-center px-4 py-3 text-[11px] font-semibold uppercase tracking-wider" style="color:var(--text-muted);">Expiration</th>
                <th class="text-center px-4 py-3 text-[11px] font-semibold uppercase tracking-wider" style="color:var(--text-muted);">Statut</th>
                <th class="text-center px-4 py-3 text-[11px] font-semibold uppercase tracking-wider" style="color:var(--text-muted);">Actions</th>
              </tr>
            </thead>
            <tbody>
              @for (v of filteredVoitures(); track v.id) {
                <tr class="border-t transition-colors duration-150"
                    style="border-color:var(--card-border);"
                    [style.background]="hoveredRow === v.id ? 'var(--surface-100)' : 'transparent'"
                    (mouseenter)="hoveredRow = v.id"
                    (mouseleave)="hoveredRow = null">
                  <td class="px-4 py-3">
                    <span class="font-mono text-xs font-bold px-2 py-1 rounded-lg"
                          style="background:rgba(30,45,61,0.08);color:var(--brand-navy);">
                      {{ v.matricule }}
                    </span>
                  </td>
                  <td class="px-4 py-3">
                    <p class="text-xs font-semibold" style="color:var(--text-primary);">{{ v.marque }}</p>
                    <p class="text-[10px]" style="color:var(--text-muted);">{{ v.modele }} · {{ v.annee }}</p>
                  </td>
                  <td class="px-4 py-3">
                    <div class="flex items-center gap-2">
                      <div class="w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold text-white flex-shrink-0"
                           [style.background]="avatarColor(v.cinClient)">
                        {{ v.cinClient.charAt(0).toUpperCase() }}
                      </div>
                      <span class="text-xs font-mono" style="color:var(--text-primary);">{{ v.cinClient }}</span>
                    </div>
                  </td>
                  <td class="text-center px-4 py-3">
                    <span class="text-xs font-bold" style="color:var(--text-primary);">{{ v.puissance }} CV</span>
                  </td>
                  <td class="text-center px-4 py-3">
                    <span class="text-sm font-bold font-mono" style="color:#6366f1;">{{ v.prime | number:'1.0-2' }}</span>
                  </td>
                  <td class="text-center px-4 py-3">
                    <span class="text-xs" style="color:var(--text-primary);">{{ v.dateExpiration | date:'dd/MM/yyyy' }}</span>
                  </td>
                  <td class="text-center px-4 py-3">
                    @if (getStatus(v) === 'active') {
                      <span class="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-1 rounded-full"
                            style="background:rgba(16,185,129,0.1);color:#10b981;">
                        <span class="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse inline-block"></span>Actif
                      </span>
                    } @else if (getStatus(v) === 'expiring') {
                      <span class="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-1 rounded-full"
                            style="background:rgba(245,158,11,0.1);color:#f59e0b;">
                        ⚠ Expire bientôt
                      </span>
                    } @else {
                      <span class="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-1 rounded-full"
                            style="background:rgba(239,68,68,0.08);color:#ef4444;">
                        ✗ Expiré
                      </span>
                    }
                  </td>
                  <td class="text-center px-4 py-3">
                    <div class="flex items-center justify-center gap-1.5">
                      <button (click)="openModal('put', v)"
                              class="w-7 h-7 rounded-lg flex items-center justify-center transition-all"
                              style="background:rgba(99,102,241,0.1);color:#6366f1;"
                              title="Modifier">
                        <svg class="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                                d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"/>
                        </svg>
                      </button>
                      <button (click)="confirmDelete(v)"
                              class="w-7 h-7 rounded-lg flex items-center justify-center transition-all"
                              style="background:rgba(239,68,68,0.08);color:#ef4444;"
                              title="Supprimer">
                        <svg class="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                                d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/>
                        </svg>
                      </button>
                    </div>
                  </td>
                </tr>
              } @empty {
                <tr>
                  <td colspan="8" class="text-center py-12">
                    <svg class="w-10 h-10 mx-auto mb-3 opacity-30" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"
                            d="M9 17a2 2 0 11-4 0 2 2 0 014 0zM19 17a2 2 0 11-4 0 2 2 0 014 0z"/>
                    </svg>
                    <p class="text-sm" style="color:var(--text-muted);">Aucun véhicule trouvé</p>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <!-- ═══ Quick Actions ═══ -->
    <div class="grid grid-cols-2 lg:grid-cols-3 gap-4">
      <button (click)="openModal('post')"
              class="card flex items-center gap-3 transition-all duration-300 cursor-pointer text-left"
              style="border:1px solid var(--card-border);">
        <div class="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
             style="background:rgba(16,185,129,0.1);">
          <svg class="w-5 h-5" style="color:#10b981;" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4"/>
          </svg>
        </div>
        <div>
          <p class="text-sm font-semibold" style="color:var(--text-primary);">POST /voiture/&#123;cinClient&#125;</p>
          <p class="text-xs" style="color:var(--text-muted);">Ajouter une voiture à un client</p>
        </div>
      </button>

      <button (click)="openModal('put', null)"
              class="card flex items-center gap-3 transition-all duration-300 cursor-pointer text-left"
              style="border:1px solid var(--card-border);">
        <div class="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
             style="background:rgba(99,102,241,0.08);">
          <svg class="w-5 h-5" style="color:#6366f1;" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                  d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"/>
          </svg>
        </div>
        <div>
          <p class="text-sm font-semibold" style="color:var(--text-primary);">PUT /voiture/&#123;id&#125;/&#123;cin&#125;</p>
          <p class="text-xs" style="color:var(--text-muted);">Modifier une voiture</p>
        </div>
      </button>

      <button (click)="openCalcModal()"
              class="card flex items-center gap-3 transition-all duration-300 cursor-pointer text-left"
              style="border:1px solid var(--card-border);">
        <div class="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
             style="background:rgba(26,143,160,0.1);">
          <svg class="w-5 h-5" style="color:var(--brand-teal);" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                  d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 13h.01M13 13h.01M13 17h.01M17 13h.01M5 3h14a2 2 0 012 2v14a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2z"/>
          </svg>
        </div>
        <div>
          <p class="text-sm font-semibold" style="color:var(--text-primary);">GET /voiture/calcul/&#123;matricule&#125;</p>
          <p class="text-xs" style="color:var(--text-muted);">Calculer la prime d'assurance</p>
        </div>
      </button>
    </div>

    <!-- ═══════════════════════════════════════════════════
         MODALS
    ════════════════════════════════════════════════════ -->

    <!-- Modal POST / PUT Voiture -->
    @if (showFormModal()) {
      <div class="fixed inset-0 z-50 flex items-center justify-center p-4"
           style="background:rgba(0,0,0,0.5);backdrop-filter:blur(4px);">
        <div class="card w-full max-w-lg animate-fade-in" style="border:1px solid var(--card-border);max-height:90vh;overflow-y:auto;">
          <div class="flex items-center justify-between mb-6">
            <div class="flex items-center gap-3">
              <div class="w-9 h-9 rounded-xl flex items-center justify-center"
                   [style.background]="modalMode() === 'post' ? 'rgba(16,185,129,0.12)' : 'rgba(99,102,241,0.12)'">
                <svg class="w-4.5 h-4.5"
                     [style.color]="modalMode() === 'post' ? '#10b981' : '#6366f1'"
                     fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                        [attr.d]="modalMode() === 'post'
                          ? 'M12 4v16m8-8H4'
                          : 'M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z'"/>
                </svg>
              </div>
              <div>
                <h2 class="text-sm font-bold" style="color:var(--text-primary);font-family:'Outfit',sans-serif;">
                  {{ modalMode() === 'post' ? 'Ajouter une voiture' : 'Modifier la voiture' }}
                </h2>
                <p class="text-[11px]" style="color:var(--text-muted);">
                  {{ modalMode() === 'post' ? 'POST /voiture/{cinClient}' : 'PUT /voiture/{idVoiture}/{cinClient}' }}
                </p>
              </div>
            </div>
            <button (click)="closeModal()" class="w-7 h-7 rounded-lg flex items-center justify-center"
                    style="background:var(--surface-200);color:var(--text-muted);">
              <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/>
              </svg>
            </button>
          </div>

          <div class="space-y-4">
            @if (modalMode() === 'put') {
              <div>
                <label class="block text-[11px] font-semibold mb-1.5 uppercase tracking-wider" style="color:var(--text-muted);">ID Voiture</label>
                <input [(ngModel)]="form.id" type="number" placeholder="ID de la voiture"
                       class="w-full px-3 py-2 text-sm rounded-xl outline-none"
                       style="background:var(--surface-100);border:1px solid var(--card-border);color:var(--text-primary);" />
              </div>
            }
            <div>
              <label class="block text-[11px] font-semibold mb-1.5 uppercase tracking-wider" style="color:var(--text-muted);">CIN Client</label>
              <input [(ngModel)]="form.cinClient" placeholder="ex: 12345678"
                     class="w-full px-3 py-2 text-sm rounded-xl outline-none"
                     style="background:var(--surface-100);border:1px solid var(--card-border);color:var(--text-primary);" />
            </div>
            <div class="grid grid-cols-2 gap-3">
              <div>
                <label class="block text-[11px] font-semibold mb-1.5 uppercase tracking-wider" style="color:var(--text-muted);">Matricule</label>
                <input [(ngModel)]="form.matricule" placeholder="ex: 123 TUN 456"
                       class="w-full px-3 py-2 text-sm rounded-xl outline-none"
                       style="background:var(--surface-100);border:1px solid var(--card-border);color:var(--text-primary);" />
              </div>
              <div>
                <label class="block text-[11px] font-semibold mb-1.5 uppercase tracking-wider" style="color:var(--text-muted);">Marque</label>
                <input [(ngModel)]="form.marque" placeholder="ex: Peugeot"
                       class="w-full px-3 py-2 text-sm rounded-xl outline-none"
                       style="background:var(--surface-100);border:1px solid var(--card-border);color:var(--text-primary);" />
              </div>
            </div>
            <div class="grid grid-cols-2 gap-3">
              <div>
                <label class="block text-[11px] font-semibold mb-1.5 uppercase tracking-wider" style="color:var(--text-muted);">Modèle</label>
                <input [(ngModel)]="form.modele" placeholder="ex: 308"
                       class="w-full px-3 py-2 text-sm rounded-xl outline-none"
                       style="background:var(--surface-100);border:1px solid var(--card-border);color:var(--text-primary);" />
              </div>
              <div>
                <label class="block text-[11px] font-semibold mb-1.5 uppercase tracking-wider" style="color:var(--text-muted);">Année</label>
                <input [(ngModel)]="form.annee" type="number" placeholder="ex: 2021"
                       class="w-full px-3 py-2 text-sm rounded-xl outline-none"
                       style="background:var(--surface-100);border:1px solid var(--card-border);color:var(--text-primary);" />
              </div>
            </div>
            <div class="grid grid-cols-2 gap-3">
              <div>
                <label class="block text-[11px] font-semibold mb-1.5 uppercase tracking-wider" style="color:var(--text-muted);">Puissance (CV)</label>
                <input [(ngModel)]="form.puissance" type="number" placeholder="ex: 90"
                       class="w-full px-3 py-2 text-sm rounded-xl outline-none"
                       style="background:var(--surface-100);border:1px solid var(--card-border);color:var(--text-primary);" />
              </div>
              <div>
                <label class="block text-[11px] font-semibold mb-1.5 uppercase tracking-wider" style="color:var(--text-muted);">Date d'expiration</label>
                <input [(ngModel)]="form.dateExpiration" type="date"
                       class="w-full px-3 py-2 text-sm rounded-xl outline-none"
                       style="background:var(--surface-100);border:1px solid var(--card-border);color:var(--text-primary);" />
              </div>
            </div>
          </div>

          <div class="flex gap-2 justify-end mt-6">
            <button (click)="closeModal()" class="btn-secondary text-xs">Annuler</button>
            <button (click)="submitForm()"
                    class="btn-primary text-xs"
                    [style.background]="modalMode() === 'post' ? '#10b981' : '#6366f1'">
              {{ modalMode() === 'post' ? 'Ajouter' : 'Modifier' }}
            </button>
          </div>
        </div>
      </div>
    }

    <!-- Modal Calculer prime -->
    @if (showCalcModal()) {
      <div class="fixed inset-0 z-50 flex items-center justify-center p-4"
           style="background:rgba(0,0,0,0.5);backdrop-filter:blur(4px);">
        <div class="card w-full max-w-sm animate-fade-in" style="border:1px solid var(--card-border);">
          <div class="flex items-center justify-between mb-5">
            <div class="flex items-center gap-3">
              <div class="w-9 h-9 rounded-xl flex items-center justify-center"
                   style="background:rgba(26,143,160,0.12);">
                <svg class="w-4 h-4" style="color:var(--brand-teal);" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                        d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 13h.01M13 13h.01M13 17h.01M17 13h.01M5 3h14a2 2 0 012 2v14a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2z"/>
                </svg>
              </div>
              <div>
                <h2 class="text-sm font-bold" style="color:var(--text-primary);font-family:'Outfit',sans-serif;">Calculer la prime</h2>
                <p class="text-[11px]" style="color:var(--text-muted);">GET /voiture/calcul/&#123;matricule&#125;</p>
              </div>
            </div>
            <button (click)="closeModal()" class="w-7 h-7 rounded-lg flex items-center justify-center"
                    style="background:var(--surface-200);color:var(--text-muted);">
              <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/>
              </svg>
            </button>
          </div>

          <div class="mb-4">
            <label class="block text-[11px] font-semibold mb-1.5 uppercase tracking-wider" style="color:var(--text-muted);">Matricule</label>
            <input [(ngModel)]="calcMatricule" placeholder="ex: 123 TUN 456"
                   class="w-full px-3 py-2 text-sm rounded-xl outline-none"
                   style="background:var(--surface-100);border:1px solid var(--card-border);color:var(--text-primary);" />
          </div>

          @if (calcResult() !== null) {
            <div class="rounded-xl p-4 mb-4 text-center"
                 style="background:rgba(26,143,160,0.08);border:1px solid rgba(26,143,160,0.2);">
              <p class="text-[11px] mb-1" style="color:var(--text-muted);">Prime calculée</p>
              <p class="text-3xl font-black font-mono" style="color:var(--brand-teal);letter-spacing:-1px;">
                {{ calcResult() | number:'1.2-2' }} DT
              </p>
            </div>
          }

          <div class="flex gap-2 justify-end">
            <button (click)="closeModal()" class="btn-secondary text-xs">Fermer</button>
            <button (click)="simulateCalc()" class="btn-primary text-xs">Calculer</button>
          </div>
        </div>
      </div>
    }

    <!-- Modal Trouver par ID -->
    @if (showFindModal()) {
      <div class="fixed inset-0 z-50 flex items-center justify-center p-4"
           style="background:rgba(0,0,0,0.5);backdrop-filter:blur(4px);">
        <div class="card w-full max-w-sm animate-fade-in" style="border:1px solid var(--card-border);">
          <div class="flex items-center justify-between mb-5">
            <div class="flex items-center gap-3">
              <div class="w-9 h-9 rounded-xl flex items-center justify-center"
                   style="background:rgba(30,45,61,0.12);">
                <svg class="w-4 h-4" style="color:var(--brand-navy);" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                        d="M21 21l-4.35-4.35M17 11A6 6 0 115 11a6 6 0 0112 0z"/>
                </svg>
              </div>
              <div>
                <h2 class="text-sm font-bold" style="color:var(--text-primary);font-family:'Outfit',sans-serif;">Trouver par ID</h2>
                <p class="text-[11px]" style="color:var(--text-muted);">GET /voiture/&#123;id&#125;</p>
              </div>
            </div>
            <button (click)="closeModal()" class="w-7 h-7 rounded-lg flex items-center justify-center"
                    style="background:var(--surface-200);color:var(--text-muted);">
              <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/>
              </svg>
            </button>
          </div>

          <div class="mb-4">
            <label class="block text-[11px] font-semibold mb-1.5 uppercase tracking-wider" style="color:var(--text-muted);">ID Voiture</label>
            <input [(ngModel)]="findId" type="number" placeholder="ex: 42"
                   class="w-full px-3 py-2 text-sm rounded-xl outline-none"
                   style="background:var(--surface-100);border:1px solid var(--card-border);color:var(--text-primary);" />
          </div>

          @if (foundVoiture()) {
            <div class="rounded-xl p-4 mb-4 space-y-2" style="background:var(--surface-100);border:1px solid var(--card-border);">
              <div class="flex justify-between">
                <span class="text-[11px]" style="color:var(--text-muted);">Matricule</span>
                <span class="text-xs font-bold font-mono" style="color:var(--brand-navy);">{{ foundVoiture()!.matricule }}</span>
              </div>
              <div class="flex justify-between">
                <span class="text-[11px]" style="color:var(--text-muted);">Marque/Modèle</span>
                <span class="text-xs font-semibold" style="color:var(--text-primary);">{{ foundVoiture()!.marque }} {{ foundVoiture()!.modele }}</span>
              </div>
              <div class="flex justify-between">
                <span class="text-[11px]" style="color:var(--text-muted);">CIN Client</span>
                <span class="text-xs font-mono" style="color:var(--text-primary);">{{ foundVoiture()!.cinClient }}</span>
              </div>
              <div class="flex justify-between">
                <span class="text-[11px]" style="color:var(--text-muted);">Prime</span>
                <span class="text-xs font-bold" style="color:#6366f1;">{{ foundVoiture()!.prime | number:'1.2-2' }} DT</span>
              </div>
            </div>
          }

          <div class="flex gap-2 justify-end">
            <button (click)="closeModal()" class="btn-secondary text-xs">Fermer</button>
            <button (click)="simulateFind()" class="btn-primary text-xs">Rechercher</button>
          </div>
        </div>
      </div>
    }

    <!-- Modal Confirmer Suppression -->
    @if (showDeleteModal()) {
      <div class="fixed inset-0 z-50 flex items-center justify-center p-4"
           style="background:rgba(0,0,0,0.5);backdrop-filter:blur(4px);">
        <div class="card w-full max-w-sm animate-fade-in" style="border:1px solid rgba(239,68,68,0.3);">
          <div class="flex flex-col items-center text-center gap-3 mb-6">
            <div class="w-12 h-12 rounded-full flex items-center justify-center"
                 style="background:rgba(239,68,68,0.1);">
              <svg class="w-6 h-6" style="color:#ef4444;" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                      d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/>
              </svg>
            </div>
            <div>
              <h2 class="text-sm font-bold" style="color:var(--text-primary);font-family:'Outfit',sans-serif;">Supprimer la voiture</h2>
              <p class="text-xs mt-1" style="color:var(--text-muted);">DELETE /voiture/&#123;id&#125;</p>
            </div>
            <p class="text-sm" style="color:var(--text-muted);">
              Voulez-vous vraiment supprimer la voiture
              <strong style="color:var(--text-primary);">{{ toDelete()?.matricule }}</strong> ?
              Cette action est irréversible.
            </p>
          </div>
          <div class="flex gap-2 justify-center">
            <button (click)="closeModal()" class="btn-secondary text-xs">Annuler</button>
            <button (click)="executeDelete()"
                    class="btn-primary text-xs"
                    style="background:#ef4444;">
              Supprimer
            </button>
          </div>
        </div>
      </div>
    }

  </div>
  `
})
export class DashboardComponent implements OnInit {

  // ── kept from original (services injected but unused in this view) ──
  loading         = signal(false);
  loadingActivity = signal(false);
  walletStats     = signal<DashboardStatsResponse | null>(null);
  carteStats      = signal<DashboardStatsResponse | null>(null);
  virementStats   = signal<DashboardStatsResponse | null>(null);
  userActivity    = signal<UserActivityStats[]>([]);

  isAdmin = () => this.auth.isAdmin();
  today   = () => new Date().toLocaleDateString('fr-FR',
    { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });

  // ── Voiture data ──
  voitures = signal<Voiture[]>([
    { id: 1, matricule: '123 TUN 4567', marque: 'Peugeot',  modele: '308',    annee: 2019, puissance: 90,  prime: 420.50, cinClient: '12345678', dateExpiration: new Date('2025-03-15') },
    { id: 2, matricule: '456 TUN 1234', marque: 'Renault',  modele: 'Clio',   annee: 2021, puissance: 75,  prime: 380.00, cinClient: '23456789', dateExpiration: new Date('2026-08-20') },
    { id: 3, matricule: '789 TUN 9876', marque: 'Volkswagen', modele: 'Golf', annee: 2020, puissance: 115, prime: 530.75, cinClient: '34567890', dateExpiration: new Date('2026-06-10') },
    { id: 4, matricule: '321 TUN 6543', marque: 'Toyota',   modele: 'Yaris',  annee: 2022, puissance: 72,  prime: 360.25, cinClient: '45678901', dateExpiration: new Date('2025-05-30') },
    { id: 5, matricule: '654 TUN 3210', marque: 'Hyundai',  modele: 'i20',    annee: 2018, puissance: 84,  prime: 395.00, cinClient: '56789012', dateExpiration: new Date('2026-12-01') },
  ]);

  // ── UI state ──
  searchQuery   = '';
  filterStatus  = 'all';
  hoveredRow: number | null = null;

  showFormModal   = signal(false);
  showCalcModal   = signal(false);
  showFindModal   = signal(false);
  showDeleteModal = signal(false);
  modalMode       = signal<'post' | 'put'>('post');
  toDelete        = signal<Voiture | null>(null);
  calcMatricule   = '';
  calcResult      = signal<number | null>(null);
  findId          = 0;
  foundVoiture    = signal<Voiture | null>(null);

  form: Partial<Voiture & { id: number }> = {};

  // ── Computed KPIs ──
  activeCount = computed(() =>
    this.voitures().filter(v => this.getStatus(v) === 'active').length
  );
  activeRate = computed(() => {
    const t = this.voitures().length;
    return t === 0 ? 0 : (this.activeCount() / t) * 100;
  });
  avgPrime = computed(() => {
    const v = this.voitures();
    if (!v.length) return 0;
    return v.reduce((s, x) => s + x.prime, 0) / v.length;
  });
  expiringCount = computed(() =>
    this.voitures().filter(v => this.getStatus(v) === 'expiring').length
  );

  filteredVoitures = computed(() => {
    const q = this.searchQuery.toLowerCase();
    return this.voitures().filter(v => {
      const matchQuery = !q
        || v.matricule.toLowerCase().includes(q)
        || v.cinClient.toLowerCase().includes(q)
        || v.marque.toLowerCase().includes(q)
        || v.modele.toLowerCase().includes(q);
      const status = this.getStatus(v);
      const matchStatus = this.filterStatus === 'all' || status === this.filterStatus;
      return matchQuery && matchStatus;
    });
  });

  // ── Helpers ──
  getStatus(v: Voiture): 'active' | 'expiring' | 'expired' {
    const now = new Date();
    const exp = new Date(v.dateExpiration);
    const diffDays = (exp.getTime() - now.getTime()) / (1000 * 60 * 60 * 24);
    if (diffDays < 0)  return 'expired';
    if (diffDays < 30) return 'expiring';
    return 'active';
  }

  readonly avatarColors = ['#6366f1','#14b8a6','#f59e0b','#ef4444','#8b5cf6','#06b6d4','#10b981','#ec4899'];
  avatarColor(s: string): string {
    let h = 0;
    for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % this.avatarColors.length;
    return this.avatarColors[h];
  }

  // ── Modal actions ──
  openModal(mode: 'post' | 'put', v: Voiture | null = null) {
    this.modalMode.set(mode);
    this.form = v ? { ...v } : {};
    this.showFormModal.set(true);
  }
  openCalcModal() { this.calcMatricule = ''; this.calcResult.set(null); this.showCalcModal.set(true); }
  openFindModal()  { this.findId = 0; this.foundVoiture.set(null); this.showFindModal.set(true); }

  closeModal() {
    this.showFormModal.set(false);
    this.showCalcModal.set(false);
    this.showFindModal.set(false);
    this.showDeleteModal.set(false);
    this.toDelete.set(null);
  }

  submitForm() {
    if (this.modalMode() === 'post') {
      const newV: Voiture = {
        id: Date.now(),
        matricule:      this.form.matricule ?? '',
        marque:         this.form.marque ?? '',
        modele:         this.form.modele ?? '',
        annee:          this.form.annee ?? new Date().getFullYear(),
        puissance:      this.form.puissance ?? 0,
        prime:          this.form.prime ?? 0,
        cinClient:      this.form.cinClient ?? '',
        dateExpiration: this.form.dateExpiration ? new Date(this.form.dateExpiration as any) : new Date(),
      };
      this.voitures.update(list => [...list, newV]);
    } else {
      this.voitures.update(list =>
        list.map(v => v.id === this.form.id ? { ...v, ...this.form, dateExpiration: new Date(this.form.dateExpiration as any) } : v)
      );
    }
    this.closeModal();
  }

  simulateCalc() {
    const v = this.voitures().find(x => x.matricule.toLowerCase() === this.calcMatricule.toLowerCase());
    this.calcResult.set(v ? v.prime : Math.round(300 + Math.random() * 400) / 1);
  }

  simulateFind() {
    const v = this.voitures().find(x => x.id === Number(this.findId));
    this.foundVoiture.set(v ?? null);
  }

  confirmDelete(v: Voiture) { this.toDelete.set(v); this.showDeleteModal.set(true); }

  executeDelete() {
    const id = this.toDelete()?.id;
    if (id != null) this.voitures.update(list => list.filter(v => v.id !== id));
    this.closeModal();
  }

  constructor(
    private walletSvc:   RegularisationService,
    private carteSvc:    RegularisationCarteService,
    private virementSvc: RegularisationVirementService,
    private auth: AuthService,
    private userSvc: UserService
  ) {}

  ngOnInit() {}
  reload() {}
}

// ── Interface locale (pas de fichier modèle séparé) ──
interface Voiture {
  id:             number;
  matricule:      string;
  marque:         string;
  modele:         string;
  annee:          number;
  puissance:      number;
  prime:          number;
  cinClient:      string;
  dateExpiration: Date;
}