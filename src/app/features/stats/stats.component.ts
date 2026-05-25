import { Component, OnInit, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RegularisationService } from '../../core/services/regularisation.service';
import { RegularisationCarteService } from '../../core/services/regularisation-carte.service';
import { RegularisationVirementService } from '../../core/services/regularisation-virement.service';
import { AuthService } from '../../core/services/auth.service';
import {
  RegularisationStatsResponse, RegularisationStatsFilter,
  RegularisationCarteStatsResponse, RegularisationCarteFilterRequest,
  RegularisationVirementStatsResponse, RegularisationVirementFilterRequest
} from '../../core/models/models';

type StatsTab = 'wallet' | 'carte' | 'virement';

@Component({
  selector: 'app-stats',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
  <div class="p-8 animate-fade-in">
    <div class="mb-6 flex items-center justify-between">
      <div>
        <p class="page-label">Analyse</p>
        <h1 class="page-title">Statistiques</h1>
        <p class="text-sm mt-1" style="color:var(--text-muted);">Historique filtrable des régularisations Wallet, Carte &amp; Virement</p>
      </div>
      <button (click)="exportCsv()" class="btn-secondary text-xs">
        <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"/>
        </svg>
        Exporter CSV
      </button>
    </div>

    <!-- Tabs -->
    <div class="flex gap-1 mb-5 p-1 rounded-xl w-fit" style="background:var(--surface-200);border:1px solid var(--card-border);">
      <button (click)="switchTab('wallet')" class="px-5 py-2 rounded-lg text-sm font-semibold transition-all duration-200 flex items-center gap-2"
              [style]="activeTab()==='wallet' ? 'background:var(--brand-navy);color:#fff;box-shadow:0 2px 8px rgba(30,45,61,0.25);' : 'color:var(--text-secondary);'">
        <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2z"/></svg>
        Wallet
        <span class="ml-1 min-w-[20px] h-5 px-1.5 rounded-full text-[10px] font-bold flex items-center justify-center"
              [style]="activeTab()==='wallet' ? 'background:rgba(255,255,255,0.2);color:#fff;' : 'background:var(--surface-300);color:var(--text-muted);'">
          {{ walletStats().length }}
        </span>
      </button>
      <button (click)="switchTab('carte')" class="px-5 py-2 rounded-lg text-sm font-semibold transition-all duration-200 flex items-center gap-2"
              [style]="activeTab()==='carte' ? 'background:var(--brand-teal);color:#fff;box-shadow:0 2px 8px rgba(26,143,160,0.35);' : 'color:var(--text-secondary);'">
        <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z"/></svg>
        Carte
        <span class="ml-1 min-w-[20px] h-5 px-1.5 rounded-full text-[10px] font-bold flex items-center justify-center"
              [style]="activeTab()==='carte' ? 'background:rgba(255,255,255,0.2);color:#fff;' : 'background:var(--surface-300);color:var(--text-muted);'">
          {{ carteStats().length }}
        </span>
      </button>
      @if (isAdmin()) {
        <button (click)="switchTab('virement')" class="px-5 py-2 rounded-lg text-sm font-semibold transition-all duration-200 flex items-center gap-2"
                [style]="activeTab()==='virement' ? 'background:#6366f1;color:#fff;box-shadow:0 2px 8px rgba(99,102,241,0.35);' : 'color:var(--text-secondary);'">
          <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4"/></svg>
          Virement
          <span class="ml-1 min-w-[20px] h-5 px-1.5 rounded-full text-[10px] font-bold flex items-center justify-center"
                [style]="activeTab()==='virement' ? 'background:rgba(255,255,255,0.2);color:#fff;' : 'background:var(--surface-300);color:var(--text-muted);'">
            {{ virementStats().length }}
          </span>
        </button>
      }
    </div>

    <!-- Filters WALLET -->
    @if (activeTab() === 'wallet') {
      <div class="card mb-6">
        <h3 class="text-sm font-semibold mb-4 flex items-center gap-2" style="color:var(--text-primary);">
          <svg class="w-4 h-4" style="color:var(--brand-teal);" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2a1 1 0 01-.293.707L13 13.414V19a1 1 0 01-.553.894l-4 2A1 1 0 017 21v-7.586L3.293 6.707A1 1 0 013 6V4z"/></svg>
          Filtres Wallet
        </h3>
        <div class="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
          <div><label class="block text-xs font-semibold uppercase tracking-wider mb-1" style="color:var(--text-secondary);">Facturier</label>
            <div class="relative"><select [(ngModel)]="wFilter.facturierName" class="select-field"><option value="">Tous</option>@for (f of facturiers; track f) { <option [value]="f">{{ f }}</option> }</select>
            <svg class="absolute right-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 pointer-events-none" style="color:var(--text-muted);" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7"/></svg></div></div>
          <div><label class="block text-xs font-semibold uppercase tracking-wider mb-1" style="color:var(--text-secondary);">FSP Solution</label>
            <div class="relative"><select [(ngModel)]="wFilter.fspSolutionLabel" class="select-field"><option value="">Tous</option>@for (f of fspSolutions; track f) { <option [value]="f">{{ f }}</option> }</select>
            <svg class="absolute right-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 pointer-events-none" style="color:var(--text-muted);" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7"/></svg></div></div>
          <div><label class="block text-xs font-semibold uppercase tracking-wider mb-1" style="color:var(--text-secondary);">Statut</label>
            <div class="relative"><select [(ngModel)]="wFilter.status" class="select-field"><option value="">Tous</option><option value="SUCCESS">Succès</option><option value="FAILED">Échec</option></select>
            <svg class="absolute right-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 pointer-events-none" style="color:var(--text-muted);" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7"/></svg></div></div>
          @if (isAdmin()) {
            <div><label class="block text-xs font-semibold uppercase tracking-wider mb-1" style="color:var(--text-secondary);">Traité par</label>
              <div class="relative"><select [(ngModel)]="wFilter.processedBy" class="select-field"><option value="">Tous</option>@for (u of allUsers(); track u) { <option [value]="u">{{ u }}</option> }</select>
              <svg class="absolute right-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 pointer-events-none" style="color:var(--text-muted);" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7"/></svg></div></div>
          }
          <div><label class="block text-xs font-semibold uppercase tracking-wider mb-1" style="color:var(--text-secondary);">Date début</label><input type="date" [(ngModel)]="wFilter.dateFrom" class="input-field"/></div>
          <div><label class="block text-xs font-semibold uppercase tracking-wider mb-1" style="color:var(--text-secondary);">Date fin</label><input type="date" [(ngModel)]="wFilter.dateTo" class="input-field"/></div>
        </div>
        <div class="flex gap-3 mt-4">
          <button (click)="applyWalletFilters()" [disabled]="loading()" class="btn-primary">@if (loading()) { <svg class="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24"><circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"/><path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/></svg> } Appliquer</button>
          <button (click)="clearWalletFilters()" class="btn-secondary">Réinitialiser</button>
        </div>
      </div>
    }

    <!-- Filters CARTE -->
    @if (activeTab() === 'carte') {
      <div class="card mb-6">
        <h3 class="text-sm font-semibold mb-4 flex items-center gap-2" style="color:var(--text-primary);">
          <svg class="w-4 h-4" style="color:var(--brand-teal);" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2a1 1 0 01-.293.707L13 13.414V19a1 1 0 01-.553.894l-4 2A1 1 0 017 21v-7.586L3.293 6.707A1 1 0 013 6V4z"/></svg>
          Filtres Carte
        </h3>
        <div class="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
          <div><label class="block text-xs font-semibold uppercase tracking-wider mb-1" style="color:var(--text-secondary);">Facturier</label>
            <div class="relative"><select [(ngModel)]="cFilter.facturierName" class="select-field"><option value="">Tous</option>@for (f of facturiers; track f) { <option [value]="f">{{ f }}</option> }</select>
            <svg class="absolute right-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 pointer-events-none" style="color:var(--text-muted);" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7"/></svg></div></div>
          <div><label class="block text-xs font-semibold uppercase tracking-wider mb-1" style="color:var(--text-secondary);">Statut</label>
            <div class="relative"><select [(ngModel)]="cFilter.status" class="select-field"><option value="">Tous</option><option value="SUCCESS">Succès</option><option value="FAILED">Échec</option></select>
            <svg class="absolute right-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 pointer-events-none" style="color:var(--text-muted);" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7"/></svg></div></div>
          <div><label class="block text-xs font-semibold uppercase tracking-wider mb-1" style="color:var(--text-secondary);">PAN (partiel)</label><input type="text" [(ngModel)]="cFilter.pan" class="input-field font-mono" placeholder="416843**9035"/></div>
          @if (isAdmin()) {
            <div><label class="block text-xs font-semibold uppercase tracking-wider mb-1" style="color:var(--text-secondary);">Traité par</label>
              <div class="relative"><select [(ngModel)]="cFilter.processedBy" class="select-field"><option value="">Tous</option>@for (u of allUsers(); track u) { <option [value]="u">{{ u }}</option> }</select>
              <svg class="absolute right-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 pointer-events-none" style="color:var(--text-muted);" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7"/></svg></div></div>
          }
          <div><label class="block text-xs font-semibold uppercase tracking-wider mb-1" style="color:var(--text-secondary);">Date début</label><input type="date" [(ngModel)]="cFilter.dateFrom" class="input-field"/></div>
          <div><label class="block text-xs font-semibold uppercase tracking-wider mb-1" style="color:var(--text-secondary);">Date fin</label><input type="date" [(ngModel)]="cFilter.dateTo" class="input-field"/></div>
        </div>
        <div class="flex gap-3 mt-4">
          <button (click)="applyCarteFilters()" [disabled]="loading()" class="btn-primary" style="background:linear-gradient(135deg,var(--brand-teal-dark),var(--brand-teal));">@if (loading()) { <svg class="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24"><circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"/><path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/></svg> } Appliquer</button>
          <button (click)="clearCarteFilters()" class="btn-secondary">Réinitialiser</button>
        </div>
      </div>
    }

    <!-- Filters VIREMENT -->
    @if (activeTab() === 'virement') {
      <div class="card mb-6">
        <h3 class="text-sm font-semibold mb-4 flex items-center gap-2" style="color:var(--text-primary);">
          <svg class="w-4 h-4" style="color:#6366f1;" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2a1 1 0 01-.293.707L13 13.414V19a1 1 0 01-.553.894l-4 2A1 1 0 017 21v-7.586L3.293 6.707A1 1 0 013 6V4z"/></svg>
          Filtres Virement
        </h3>
        <div class="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
          <div><label class="block text-xs font-semibold uppercase tracking-wider mb-1" style="color:var(--text-secondary);">Facturier</label>
            <div class="relative"><select [(ngModel)]="vFilter.facturierName" class="select-field"><option value="">Tous</option>@for (f of facturiers; track f) { <option [value]="f">{{ f }}</option> }</select>
            <svg class="absolute right-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 pointer-events-none" style="color:var(--text-muted);" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7"/></svg></div></div>
          <div><label class="block text-xs font-semibold uppercase tracking-wider mb-1" style="color:var(--text-secondary);">Statut</label>
            <div class="relative"><select [(ngModel)]="vFilter.status" class="select-field"><option value="">Tous</option><option value="SUCCESS">Succès</option><option value="FAILED">Échec</option></select>
            <svg class="absolute right-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 pointer-events-none" style="color:var(--text-muted);" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7"/></svg></div></div>
          @if (isAdmin()) {
            <div><label class="block text-xs font-semibold uppercase tracking-wider mb-1" style="color:var(--text-secondary);">Traité par</label>
              <div class="relative"><select [(ngModel)]="vFilter.processedBy" class="select-field"><option value="">Tous</option>@for (u of allUsers(); track u) { <option [value]="u">{{ u }}</option> }</select>
              <svg class="absolute right-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 pointer-events-none" style="color:var(--text-muted);" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7"/></svg></div></div>
          }
          <div><label class="block text-xs font-semibold uppercase tracking-wider mb-1" style="color:var(--text-secondary);">Date début</label><input type="date" [(ngModel)]="vFilter.dateFrom" class="input-field"/></div>
          <div><label class="block text-xs font-semibold uppercase tracking-wider mb-1" style="color:var(--text-secondary);">Date fin</label><input type="date" [(ngModel)]="vFilter.dateTo" class="input-field"/></div>
        </div>
        <div class="flex gap-3 mt-4">
          <button (click)="applyVirementFilters()" [disabled]="loading()" class="btn-primary" style="background:linear-gradient(135deg,#4f46e5,#6366f1);">@if (loading()) { <svg class="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24"><circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"/><path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/></svg> } Appliquer</button>
          <button (click)="clearVirementFilters()" class="btn-secondary">Réinitialiser</button>
        </div>
      </div>
    }

    <!-- Search référence -->
    <div class="card mb-4 py-3 px-4">
      <div class="flex items-center gap-3">
        <svg class="w-4 h-4 flex-shrink-0" style="color:var(--text-muted);" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-4.35-4.35M17 11A6 6 0 105 11a6 6 0 0012 0z"/></svg>
        <input type="text" [ngModel]="searchRef()" (ngModelChange)="searchRef.set($event); onSearchChange()" class="input-field flex-1" placeholder="Rechercher par référence…" style="font-family:var(--font-mono,monospace);font-size:0.8rem;"/>
        @if (searchRef()) {
          <button (click)="searchRef.set(''); onSearchChange()" class="text-xs px-2 py-1 rounded-md transition-colors" style="color:var(--text-muted);background:var(--surface-200);border:1px solid var(--card-border);">✕ Effacer</button>
        }
      </div>
      @if (searchRef()) {
        <p class="text-xs mt-2" style="color:var(--text-muted);">
          Filtre actif : <span class="font-mono" style="color:var(--brand-teal);">"{{ searchRef() }}"</span> — {{ currentCount() }} résultat(s)
        </p>
      }
    </div>

    <!-- Table WALLET -->
    @if (activeTab() === 'wallet') {
      <div class="card p-0 overflow-hidden">
        <div class="overflow-x-auto">
          <table class="w-full">
            <thead class="sticky top-0" style="background:var(--surface-50);border-bottom:1px solid var(--card-border);">
              <tr>
                <th class="table-header text-left">Référence</th><th class="table-header text-left">Montant</th>
                <th class="table-header text-left">Facturier</th><th class="table-header text-left">FSP Solution</th>
                <th class="table-header text-left">Compte source</th><th class="table-header text-left">Code Transaction</th>
                <th class="table-header text-left">Statut</th><th class="table-header text-left">Traité par</th>
                <th class="table-header text-left">Date</th><th class="table-header text-left">Détail</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              @if (loading()) {
                @for (i of [1,2,3,4,5]; track i) { <tr>@for (j of [1,2,3,4,5,6,7,8,9,10]; track j) { <td class="table-cell"><div class="shimmer h-4 rounded w-20"></div></td> }</tr> }
              } @else if (pagedWallet().length === 0) {
                <tr><td colspan="10" class="text-center py-12 text-sm" style="color:var(--text-muted);">Aucun résultat trouvé</td></tr>
              } @else {
                @for (s of pagedWallet(); track s.id) {
                  <tr class="table-row transition-colors">
                    <td class="table-cell font-mono text-xs">{{ s.reference }}</td>
                    <td class="table-cell font-mono text-xs">{{ s.amount | number }}</td>
                    <td class="table-cell">@if (s.facturierName) { <span class="px-2 py-1 rounded-lg text-xs font-medium" style="background:rgba(26,143,160,0.1);color:var(--brand-teal);">{{ s.facturierName }}</span> } @else { <span class="text-xs" style="color:var(--text-muted);">—</span> }</td>
                    <td class="table-cell">@if (s.fspSolutionLabel) { <span class="px-2 py-1 rounded-lg text-xs" style="background:var(--surface-200);color:var(--text-secondary);">{{ s.fspSolutionLabel }}</span> } @else { <span class="text-xs" style="color:var(--text-muted);">—</span> }</td>
                    <td class="table-cell">@if (s.sourceAccount) { <span class="font-mono text-xs px-2 py-1 rounded-lg" style="background:rgba(245,158,11,0.08);color:#b45309;">{{ s.sourceAccount }}</span> } @else { <span class="text-xs" style="color:var(--text-muted);">—</span> }</td>
                    <td class="table-cell">@if (s.transactionCode) { <span class="font-mono text-xs px-2 py-1 rounded-lg" style="background:rgba(99,102,241,0.08);color:#6366f1;">{{ s.transactionCode }}</span> } @else { <span class="text-xs" style="color:var(--text-muted);">—</span> }</td>
                    <td class="table-cell">@if (s.status === 'SUCCESS') { <span class="badge-success">✓ Succès</span> } @else { <span class="badge-failed">✗ Échec</span> }</td>
                    <td class="table-cell text-xs" style="color:var(--text-secondary);">{{ s.processedBy }}</td>
                    <td class="table-cell text-xs font-mono" style="color:var(--text-secondary);">{{ formatDate(s.processedAt) }}</td>
                    <td class="table-cell">@if (s.errorMessage) { <span class="text-xs truncate max-w-32 block" style="color:#dc2626;" [title]="s.errorMessage">{{ s.errorMessage | slice:0:40 }}...</span> } @else { <span class="text-xs" style="color:var(--text-muted);">—</span> }</td>
                  </tr>
                }
              }
            </tbody>
          </table>
        </div>
        @if (!loading() && filteredWallet().length > pageSize()) {
          <ng-container *ngTemplateOutlet="paginationTpl; context: { total: filteredWallet().length, page: walletPage(), tab: 'wallet' }"></ng-container>
        }
      </div>
    }

    <!-- Table CARTE -->
    @if (activeTab() === 'carte') {
      <div class="card p-0 overflow-hidden">
        <div class="overflow-x-auto">
          <table class="w-full">
            <thead class="sticky top-0" style="background:var(--surface-50);border-bottom:1px solid var(--card-border);">
              <tr>
                <th class="table-header text-left">Référence</th><th class="table-header text-left">Montant</th>
                <th class="table-header text-left">Facturier</th><th class="table-header text-left">PAN</th>
                <th class="table-header text-left">Code appro.</th><th class="table-header text-left">Déposé</th>
                <th class="table-header text-left">Statut</th><th class="table-header text-left">Traité par</th>
                <th class="table-header text-left">Date</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              @if (loading()) {
                @for (i of [1,2,3,4,5]; track i) { <tr>@for (j of [1,2,3,4,5,6,7,8,9]; track j) { <td class="table-cell"><div class="shimmer h-4 rounded w-20"></div></td> }</tr> }
              } @else if (pagedCarte().length === 0) {
                <tr><td colspan="9" class="text-center py-12 text-sm" style="color:var(--text-muted);">Aucun résultat trouvé</td></tr>
              } @else {
                @for (s of pagedCarte(); track s.id) {
                  <tr class="table-row transition-colors">
                    <td class="table-cell font-mono text-xs">{{ s.reference }}</td>
                    <td class="table-cell font-mono text-xs">{{ s.amount | number }}</td>
                    <td class="table-cell">@if (s.facturierName) { <span class="px-2 py-1 rounded-lg text-xs font-medium" style="background:rgba(26,143,160,0.1);color:var(--brand-teal);">{{ s.facturierName }}</span> } @else { <span class="text-xs" style="color:var(--text-muted);">—</span> }</td>
                    <td class="table-cell">@if (s.pan) { <span class="font-mono text-xs px-2 py-1 rounded-lg" style="background:rgba(99,102,241,0.08);color:#6366f1;">{{ s.pan }}</span> } @else { <span class="text-xs" style="color:var(--text-muted);">—</span> }</td>
                    <td class="table-cell font-mono text-xs">{{ s.approvalCode || '—' }}</td>
                    <td class="table-cell font-mono text-xs">{{ s.depositedAmount | number }}</td>
                    <td class="table-cell">@if (s.status === 'SUCCESS') { <span class="badge-success">✓ Succès</span> } @else { <span class="badge-failed">✗ Échec</span> }</td>
                    <td class="table-cell text-xs" style="color:var(--text-secondary);">{{ s.processedBy }}</td>
                    <td class="table-cell text-xs font-mono" style="color:var(--text-secondary);">{{ formatDate(s.processedAt) }}</td>
                  </tr>
                }
              }
            </tbody>
          </table>
        </div>
        @if (!loading() && filteredCarte().length > pageSize()) {
          <ng-container *ngTemplateOutlet="paginationTpl; context: { total: filteredCarte().length, page: cartePage(), tab: 'carte' }"></ng-container>
        }
      </div>
    }

    <!-- Table VIREMENT -->
    @if (activeTab() === 'virement') {
      <div class="card p-0 overflow-hidden">
        <div class="overflow-x-auto">
          <table class="w-full">
            <thead class="sticky top-0" style="background:var(--surface-50);border-bottom:1px solid var(--card-border);">
              <tr>
                <th class="table-header text-left">Référence</th><th class="table-header text-left">Montant</th>
                <th class="table-header text-left">Facturier</th><th class="table-header text-left">Compte source</th>
                <th class="table-header text-left">Code autorisation</th><th class="table-header text-left">Statut</th>
                <th class="table-header text-left">Traité par</th><th class="table-header text-left">Date</th>
                <th class="table-header text-left">Détail</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              @if (loading()) {
                @for (i of [1,2,3,4,5]; track i) { <tr>@for (j of [1,2,3,4,5,6,7,8,9]; track j) { <td class="table-cell"><div class="shimmer h-4 rounded w-20"></div></td> }</tr> }
              } @else if (pagedVirement().length === 0) {
                <tr><td colspan="9" class="text-center py-12 text-sm" style="color:var(--text-muted);">Aucun résultat trouvé</td></tr>
              } @else {
                @for (s of pagedVirement(); track s.id) {
                  <tr class="table-row transition-colors">
                    <td class="table-cell font-mono text-xs">{{ s.reference }}</td>
                    <td class="table-cell font-mono text-xs">{{ s.amount | number }}</td>
                    <td class="table-cell">@if (s.facturierName) { <span class="px-2 py-1 rounded-lg text-xs font-medium" style="background:rgba(99,102,241,0.1);color:#6366f1;">{{ s.facturierName }}</span> } @else { <span class="text-xs" style="color:var(--text-muted);">—</span> }</td>
                    <td class="table-cell">@if (s.sourceAccount) { <span class="font-mono text-xs px-2 py-1 rounded-lg" style="background:rgba(245,158,11,0.08);color:#b45309;">{{ s.sourceAccount }}</span> } @else { <span class="text-xs" style="color:var(--text-muted);">—</span> }</td>
                    <td class="table-cell">@if (s.authorizationCode) { <span class="font-mono text-xs px-2 py-1 rounded-lg" style="background:rgba(99,102,241,0.08);color:#6366f1;">{{ s.authorizationCode }}</span> } @else { <span class="text-xs" style="color:var(--text-muted);">—</span> }</td>
                    <td class="table-cell">@if (s.status === 'SUCCESS') { <span class="badge-success">✓ Succès</span> } @else { <span class="badge-failed">✗ Échec</span> }</td>
                    <td class="table-cell text-xs" style="color:var(--text-secondary);">{{ s.processedBy }}</td>
                    <td class="table-cell text-xs font-mono" style="color:var(--text-secondary);">{{ formatDate(s.processedAt) }}</td>
                    <td class="table-cell">@if (s.errorMessage) { <span class="text-xs truncate max-w-32 block" style="color:#dc2626;" [title]="s.errorMessage">{{ s.errorMessage | slice:0:40 }}...</span> } @else { <span class="text-xs" style="color:var(--text-muted);">—</span> }</td>
                  </tr>
                }
              }
            </tbody>
          </table>
        </div>
        @if (!loading() && filteredVirement().length > pageSize()) {
          <ng-container *ngTemplateOutlet="paginationTpl; context: { total: filteredVirement().length, page: virementPage(), tab: 'virement' }"></ng-container>
        }
      </div>
    }

    <!-- Pagination template -->
    <ng-template #paginationTpl let-total="total" let-page="page" let-tab="tab">
      <div class="flex items-center justify-between px-4 py-3" style="border-top:1px solid var(--card-border);">
        <span class="text-xs" style="color:var(--text-muted);">{{ (page-1)*pageSize()+1 }}–{{ min(page*pageSize(),total) }} sur {{ total }} entrées</span>
        <div class="flex items-center gap-1">
          <button (click)="goToPage(tab,1)" [disabled]="page===1" class="pagination-btn" [class.pagination-btn-disabled]="page===1">«</button>
          <button (click)="goToPage(tab,page-1)" [disabled]="page===1" class="pagination-btn" [class.pagination-btn-disabled]="page===1">‹</button>
          @for (p of getPageNumbers(total,page); track p) {
            @if (p===-1) { <span class="px-1 text-xs" style="color:var(--text-muted);">…</span> }
            @else { <button (click)="goToPage(tab,p)" class="pagination-btn" [class.pagination-btn-active]="p===page">{{ p }}</button> }
          }
          <button (click)="goToPage(tab,page+1)" [disabled]="page===totalPages(total)" class="pagination-btn" [class.pagination-btn-disabled]="page===totalPages(total)">›</button>
          <button (click)="goToPage(tab,totalPages(total))" [disabled]="page===totalPages(total)" class="pagination-btn" [class.pagination-btn-disabled]="page===totalPages(total)">»</button>
        </div>
        <div class="flex items-center gap-2">
          <span class="text-xs" style="color:var(--text-muted);">Lignes :</span>
          <select [ngModel]="pageSize()" (ngModelChange)="pageSize.set(+$event); onPageSizeChange()" class="select-field text-xs py-1 w-16">
            <option [value]="10">10</option><option [value]="25">25</option><option [value]="50">50</option><option [value]="100">100</option>
          </select>
        </div>
      </div>
    </ng-template>
  </div>
  `,
  styles: [`
    .pagination-btn { min-width:28px;height:28px;padding:0 6px;border-radius:6px;font-size:12px;font-weight:500;border:1px solid var(--card-border);background:var(--surface-100);color:var(--text-secondary);transition:all 0.15s;display:flex;align-items:center;justify-content:center; }
    .pagination-btn:hover:not(:disabled) { background:var(--surface-200);color:var(--text-primary); }
    .pagination-btn-active { background:var(--brand-navy) !important;color:#fff !important;border-color:var(--brand-navy) !important; }
    .pagination-btn-disabled { opacity:0.35;cursor:not-allowed; }
  `]
})
export class StatsComponent implements OnInit {
  activeTab     = signal<StatsTab>('wallet');
  loading       = signal(false);
  walletStats   = signal<RegularisationStatsResponse[]>([]);
  carteStats    = signal<RegularisationCarteStatsResponse[]>([]);
  virementStats = signal<RegularisationVirementStatsResponse[]>([]);
  allUsers      = signal<string[]>([]);
  loadingUsers  = signal(false);

  wFilter: RegularisationStatsFilter           = {};
  cFilter: RegularisationCarteFilterRequest     = {};
  vFilter: RegularisationVirementFilterRequest  = {};

  facturiers   = ['STEG', 'SONEDE', 'STA', 'TOPNET', 'CNTE'];
  fspSolutions = ['ENDACASH', 'WAFACASH', 'Zitouna Paiement'];

  walletPage   = signal(1);
  cartePage    = signal(1);
  virementPage = signal(1);
  pageSize     = signal(10);

  isAdmin = () => this.auth.isAdmin();
  searchRef = signal('');

  currentCount = computed(() => {
    if (this.activeTab() === 'wallet')   return this.filteredWallet().length;
    if (this.activeTab() === 'carte')    return this.filteredCarte().length;
    return this.filteredVirement().length;
  });

  filteredWallet = computed(() => {
    const q = this.searchRef().trim().toLowerCase();
    return q ? this.walletStats().filter(s => s.reference?.toLowerCase().includes(q)) : this.walletStats();
  });
  filteredCarte = computed(() => {
    const q = this.searchRef().trim().toLowerCase();
    return q ? this.carteStats().filter(s => s.reference?.toLowerCase().includes(q)) : this.carteStats();
  });
  filteredVirement = computed(() => {
    const q = this.searchRef().trim().toLowerCase();
    return q ? this.virementStats().filter(s => s.reference?.toLowerCase().includes(q)) : this.virementStats();
  });

  onSearchChange() { this.walletPage.set(1); this.cartePage.set(1); this.virementPage.set(1); }

  pagedWallet   = computed(() => { const s=(this.walletPage()-1)*this.pageSize(); return this.filteredWallet().slice(s, s+this.pageSize()); });
  pagedCarte    = computed(() => { const s=(this.cartePage()-1)*this.pageSize();  return this.filteredCarte().slice(s, s+this.pageSize()); });
  pagedVirement = computed(() => { const s=(this.virementPage()-1)*this.pageSize(); return this.filteredVirement().slice(s, s+this.pageSize()); });

  constructor(
    private svc:         RegularisationService,
    private carteSvc:    RegularisationCarteService,
    private virementSvc: RegularisationVirementService,
    private auth:        AuthService
  ) {}

  ngOnInit() {
    this.loadWallet();
    this.loadCarte();
    if (this.isAdmin()) this.loadVirement();
    this.loadUsers();
  }

  switchTab(tab: StatsTab) {
    this.activeTab.set(tab);
    this.walletPage.set(1); this.cartePage.set(1); this.virementPage.set(1);
  }

  loadUsers() {
    this.loadingUsers.set(true);
    let done = 0;
    const tryFinish = () => { if (++done >= 3) this.loadingUsers.set(false); };
    const merge = (data: { processedBy?: string }[]) => {
      const set = new Set<string>(this.allUsers());
      data.forEach(s => { if (s.processedBy) set.add(s.processedBy); });
      this.allUsers.set([...set].sort());
    };
    this.svc.getStats().subscribe({ next: d => { merge(d); tryFinish(); }, error: () => tryFinish() });
    this.carteSvc.getStats().subscribe({ next: d => { merge(d); tryFinish(); }, error: () => tryFinish() });
    this.virementSvc.getStats().subscribe({ next: d => { merge(d); tryFinish(); }, error: () => tryFinish() });
  }

  loadWallet() {
    this.loading.set(true);
    this.svc.getStats().subscribe({ next: d => { this.walletStats.set(d); this.walletPage.set(1); this.loading.set(false); }, error: () => this.loading.set(false) });
  }
  loadCarte() {
    this.loading.set(true);
    this.carteSvc.getStats().subscribe({ next: d => { this.carteStats.set(d); this.cartePage.set(1); this.loading.set(false); }, error: () => this.loading.set(false) });
  }
  loadVirement() {
    this.loading.set(true);
    this.virementSvc.getStats().subscribe({ next: d => { this.virementStats.set(d); this.virementPage.set(1); this.loading.set(false); }, error: () => this.loading.set(false) });
  }

  applyWalletFilters() {
    this.loading.set(true);
    const c: RegularisationStatsFilter = {};
    if (this.wFilter.facturierName)    c.facturierName    = this.wFilter.facturierName;
    if (this.wFilter.fspSolutionLabel) c.fspSolutionLabel = this.wFilter.fspSolutionLabel;
    if (this.wFilter.status)           c.status           = this.wFilter.status;
    if (this.wFilter.processedBy)      c.processedBy      = this.wFilter.processedBy;
    if (this.wFilter.dateFrom)         c.dateFrom         = this.wFilter.dateFrom;
    if (this.wFilter.dateTo)           c.dateTo           = this.wFilter.dateTo;
    this.svc.getStatsFiltered(c).subscribe({ next: d => { this.walletStats.set(d); this.walletPage.set(1); this.loading.set(false); }, error: () => this.loading.set(false) });
  }
  applyCarteFilters() {
    this.loading.set(true);
    const c: RegularisationCarteFilterRequest = {};
    if (this.cFilter.facturierName) c.facturierName = this.cFilter.facturierName;
    if (this.cFilter.status)        c.status        = this.cFilter.status;
    if (this.cFilter.processedBy)   c.processedBy   = this.cFilter.processedBy;
    if (this.cFilter.pan)           c.pan           = this.cFilter.pan;
    if (this.cFilter.dateFrom)      c.dateFrom      = this.cFilter.dateFrom;
    if (this.cFilter.dateTo)        c.dateTo        = this.cFilter.dateTo;
    this.carteSvc.getStatsFiltered(c).subscribe({ next: d => { this.carteStats.set(d); this.cartePage.set(1); this.loading.set(false); }, error: () => this.loading.set(false) });
  }
  applyVirementFilters() {
    this.loading.set(true);
    const c: RegularisationVirementFilterRequest = {};
    if (this.vFilter.facturierName) c.facturierName = this.vFilter.facturierName;
    if (this.vFilter.status)        c.status        = this.vFilter.status;
    if (this.vFilter.processedBy)   c.processedBy   = this.vFilter.processedBy;
    if (this.vFilter.dateFrom)      c.dateFrom      = this.vFilter.dateFrom;
    if (this.vFilter.dateTo)        c.dateTo        = this.vFilter.dateTo;
    this.virementSvc.getStatsFiltered(c).subscribe({ next: d => { this.virementStats.set(d); this.virementPage.set(1); this.loading.set(false); }, error: () => this.loading.set(false) });
  }

  clearWalletFilters()   { this.wFilter = {}; this.loadWallet(); }
  clearCarteFilters()    { this.cFilter = {}; this.loadCarte(); }
  clearVirementFilters() { this.vFilter = {}; this.loadVirement(); }

  totalPages(total: number) { return Math.ceil(total / this.pageSize()); }

  goToPage(tab: string, page: number) {
    const total = tab === 'wallet' ? this.filteredWallet().length : tab === 'carte' ? this.filteredCarte().length : this.filteredVirement().length;
    const p = Math.max(1, Math.min(page, this.totalPages(total)));
    if (tab === 'wallet') this.walletPage.set(p);
    else if (tab === 'carte') this.cartePage.set(p);
    else this.virementPage.set(p);
  }

  onPageSizeChange() { this.walletPage.set(1); this.cartePage.set(1); this.virementPage.set(1); }

  getPageNumbers(total: number, current: number): number[] {
    const max = this.totalPages(total);
    if (max <= 7) return Array.from({ length: max }, (_, i) => i + 1);
    const pages: number[] = [1];
    if (current - 1 > 2) pages.push(-1);
    for (let i = Math.max(2, current - 1); i <= Math.min(max - 1, current + 1); i++) pages.push(i);
    if (current + 1 < max - 1) pages.push(-1);
    pages.push(max);
    return pages;
  }

  min(a: number, b: number) { return Math.min(a, b); }

  exportCsv() {
    if (this.activeTab() === 'wallet') {
      const h = ['ID','Référence','Montant','Facturier','FSP','Compte source','Code Transaction','Statut','Traité par','Date','Erreur'];
      const r = this.walletStats().map(s => [s.id,s.reference,s.amount,s.facturierName??'',s.fspSolutionLabel??'',s.sourceAccount??'',s.transactionCode??'',s.status,s.processedBy,s.processedAt,s.errorMessage??'']);
      this.downloadCsv([h,...r], 'stats_wallet.csv');
    } else if (this.activeTab() === 'carte') {
      const h = ['ID','Référence','Montant','Facturier','PAN','Code Appro','Déposé','OrderID','Statut','Traité par','Date'];
      const r = this.carteStats().map(s => [s.id,s.reference,s.amount,s.facturierName??'',s.pan??'',s.approvalCode??'',s.depositedAmount,s.orderId??'',s.status,s.processedBy,s.processedAt]);
      this.downloadCsv([h,...r], 'stats_carte.csv');
    } else {
      const h = ['ID','Référence','Montant','Facturier','Compte Source','Code Autorisation','Statut','Traité par','Date','Erreur'];
      const r = this.virementStats().map(s => [s.id,s.reference,s.amount,s.facturierName??'',s.sourceAccount??'',s.authorizationCode??'',s.status,s.processedBy,s.processedAt,s.errorMessage??'']);
      this.downloadCsv([h,...r], 'stats_virement.csv');
    }
  }

  private downloadCsv(data: any[][], filename: string) {
    const csv = data.map(r => r.join(';')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = filename; a.click();
    URL.revokeObjectURL(url);
  }

  formatDate(d: string): string {
    if (!d) return '—';
    return new Date(d).toLocaleString('fr-FR', { day:'2-digit', month:'2-digit', year:'2-digit', hour:'2-digit', minute:'2-digit' });
  }
}
