import { Component, OnInit, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RegularisationService } from '../../core/services/regularisation.service';
import { RegularisationCarteService } from '../../core/services/regularisation-carte.service';
import { RegularisationVirementService } from '../../core/services/regularisation-virement.service';
import { AuthService } from '../../core/services/auth.service';
import {
  FailedRegularisationResponse,
  FailedRegularisationCarteResponse,
  FailedRegularisationVirementResponse
} from '../../core/models/models';

type FailedTab = 'wallet' | 'carte' | 'virement';

@Component({
  selector: 'app-failed',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
  <div class="p-8 animate-fade-in">
    <div class="mb-6 flex items-center justify-between">
      <div>
        <p class="page-label">Analyse</p>
        <h1 class="page-title">Échecs de régularisation</h1>
        <p class="text-sm mt-1" style="color:var(--text-muted);">Régularisations échouées Wallet, Carte &amp; Virement — suivi et résolution</p>
      </div>
      <div class="flex gap-2">
        <span class="badge-failed">{{ totalUnresolved() }} non résolus</span>
        <span class="badge-success">{{ totalResolved() }} résolus</span>
      </div>
    </div>

    <!-- Tabs -->
    <div class="flex gap-1 mb-5 p-1 rounded-xl w-fit" style="background:var(--surface-200);border:1px solid var(--card-border);">
      <button (click)="switchTab('wallet')" class="px-5 py-2 rounded-lg text-sm font-semibold transition-all duration-200 flex items-center gap-2"
              [style]="activeTab()==='wallet' ? 'background:var(--brand-navy);color:#fff;' : 'color:var(--text-secondary);'">
        <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2z"/></svg>
        Wallet
        <span class="min-w-[20px] h-5 px-1.5 rounded-full text-[10px] font-bold flex items-center justify-center"
              [style]="activeTab()==='wallet' ? 'background:rgba(255,255,255,0.2);color:#fff;' : 'background:rgba(239,68,68,0.15);color:#dc2626;'">
          {{ walletUnresolved() }}
        </span>
      </button>
      <button (click)="switchTab('carte')" class="px-5 py-2 rounded-lg text-sm font-semibold transition-all duration-200 flex items-center gap-2"
              [style]="activeTab()==='carte' ? 'background:var(--brand-teal);color:#fff;' : 'color:var(--text-secondary);'">
        <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z"/></svg>
        Carte
        <span class="min-w-[20px] h-5 px-1.5 rounded-full text-[10px] font-bold flex items-center justify-center"
              [style]="activeTab()==='carte' ? 'background:rgba(255,255,255,0.2);color:#fff;' : 'background:rgba(239,68,68,0.15);color:#dc2626;'">
          {{ carteUnresolved() }}
        </span>
      </button>
      @if (isAdmin()) {
        <button (click)="switchTab('virement')" class="px-5 py-2 rounded-lg text-sm font-semibold transition-all duration-200 flex items-center gap-2"
                [style]="activeTab()==='virement' ? 'background:#6366f1;color:#fff;' : 'color:var(--text-secondary);'">
          <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4"/></svg>
          Virement
          <span class="min-w-[20px] h-5 px-1.5 rounded-full text-[10px] font-bold flex items-center justify-center"
                [style]="activeTab()==='virement' ? 'background:rgba(255,255,255,0.2);color:#fff;' : 'background:rgba(239,68,68,0.15);color:#dc2626;'">
            {{ virementUnresolved() }}
          </span>
        </button>
      }
    </div>

    <!-- Filters (shared) -->
    <div class="card mb-6">
      <div class="flex flex-wrap gap-3 items-end">
        <div>
          <label class="block text-xs font-semibold uppercase tracking-wider mb-1" style="color:var(--text-secondary);">Facturier</label>
          <div class="relative">
            <select [(ngModel)]="draftFacturier" class="select-field w-36">
              <option value="">Tous</option>
              @for (f of facturiers; track f) { <option [value]="f">{{ f }}</option> }
            </select>
            <svg class="absolute right-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 pointer-events-none" style="color:var(--text-muted);" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7"/></svg>
          </div>
        </div>

        @if (activeTab() === 'wallet') {
          <div>
            <label class="block text-xs font-semibold uppercase tracking-wider mb-1" style="color:var(--text-secondary);">FSP</label>
            <div class="relative">
              <select [(ngModel)]="draftFsp" class="select-field w-40">
                <option value="">Tous</option>
                @for (f of fspSolutions; track f) { <option [value]="f">{{ f }}</option> }
              </select>
              <svg class="absolute right-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 pointer-events-none" style="color:var(--text-muted);" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7"/></svg>
            </div>
          </div>
          <div>
            <label class="block text-xs font-semibold uppercase tracking-wider mb-1" style="color:var(--text-secondary);">Compte source</label>
            <input type="text" [(ngModel)]="draftSourceAccount" class="input-field w-40 font-mono" placeholder="Wallet masqué..."/>
          </div>
        }

        @if (activeTab() === 'carte') {
          <div>
            <label class="block text-xs font-semibold uppercase tracking-wider mb-1" style="color:var(--text-secondary);">PAN</label>
            <input type="text" [(ngModel)]="draftPan" class="input-field w-40 font-mono" placeholder="416843**..."/>
          </div>
        }

        @if (activeTab() === 'virement') {
          <div>
            <label class="block text-xs font-semibold uppercase tracking-wider mb-1" style="color:var(--text-secondary);">Compte source</label>
            <input type="text" [(ngModel)]="draftVirCompte" class="input-field w-44 font-mono" placeholder="RIB / IBAN..."/>
          </div>
          <div>
            <label class="block text-xs font-semibold uppercase tracking-wider mb-1" style="color:var(--text-secondary);">Code autorisation</label>
            <input type="text" [(ngModel)]="draftVirAuthCode" class="input-field w-44 font-mono" placeholder="AUTH..."/>
          </div>
        }

        <div>
          <label class="block text-xs font-semibold uppercase tracking-wider mb-1" style="color:var(--text-secondary);">Statut</label>
          <div class="relative">
            <select [(ngModel)]="draftResolved" class="select-field w-36">
              <option value="">Tous</option>
              <option value="false">Non résolus</option>
              <option value="true">Résolus</option>
            </select>
            <svg class="absolute right-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 pointer-events-none" style="color:var(--text-muted);" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7"/></svg>
          </div>
        </div>

        <div>
          <label class="block text-xs font-semibold uppercase tracking-wider mb-1" style="color:var(--text-secondary);">Recherche</label>
          <input type="text" [(ngModel)]="draftSearch" class="input-field w-44" placeholder="Référence, erreur..."/>
        </div>

        <div>
          <label class="block text-xs font-semibold uppercase tracking-wider mb-1" style="color:var(--text-secondary);">Date début</label>
          <input type="date" [(ngModel)]="draftDateFrom" class="input-field w-36"/>
        </div>
        <div>
          <label class="block text-xs font-semibold uppercase tracking-wider mb-1" style="color:var(--text-secondary);">Date fin</label>
          <input type="date" [(ngModel)]="draftDateTo" class="input-field w-36"/>
        </div>

        <div class="flex gap-2 items-end">
          <button (click)="applyFilters()" class="btn-primary text-xs">
            <svg class="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2a1 1 0 01-.293.707L13 13.414V19a1 1 0 01-.553.894l-4 2A1 1 0 017 21v-7.586L3.293 6.707A1 1 0 013 6V4z"/></svg>
            Filtrer
          </button>
          <button (click)="resetFilters()" class="btn-secondary text-xs">Réinitialiser</button>
          <button (click)="exportCsv()" class="btn-secondary text-xs">
            <svg class="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"/></svg>
            CSV
          </button>
        </div>
      </div>

      <!-- Active filter chips -->
      @if (hasActiveFilters()) {
        <div class="flex flex-wrap gap-2 mt-3 pt-3" style="border-top:1px solid var(--card-border);">
          @if (filterFacturier()) { <span class="filter-chip">Facturier: {{ filterFacturier() }} <button (click)="removeFilter('facturier')" class="ml-1 opacity-60 hover:opacity-100">✕</button></span> }
          @if (filterFsp())       { <span class="filter-chip">FSP: {{ filterFsp() }} <button (click)="removeFilter('fsp')" class="ml-1 opacity-60 hover:opacity-100">✕</button></span> }
          @if (filterPan())       { <span class="filter-chip">PAN: {{ filterPan() }} <button (click)="removeFilter('pan')" class="ml-1 opacity-60 hover:opacity-100">✕</button></span> }
          @if (filterSourceAccount()) { <span class="filter-chip">Compte: {{ filterSourceAccount() }} <button (click)="removeFilter('sourceAccount')" class="ml-1 opacity-60 hover:opacity-100">✕</button></span> }
          @if (filterVirAuthCode()) { <span class="filter-chip">Auth: {{ filterVirAuthCode() }} <button (click)="removeFilter('virAuthCode')" class="ml-1 opacity-60 hover:opacity-100">✕</button></span> }
          @if (filterResolved())  { <span class="filter-chip">{{ filterResolved() === 'true' ? 'Résolus' : 'Non résolus' }} <button (click)="removeFilter('resolved')" class="ml-1 opacity-60 hover:opacity-100">✕</button></span> }
          @if (filterSearch())    { <span class="filter-chip">Recherche: "{{ filterSearch() }}" <button (click)="removeFilter('search')" class="ml-1 opacity-60 hover:opacity-100">✕</button></span> }
          @if (filterDateFrom())  { <span class="filter-chip">Depuis: {{ filterDateFrom() }} <button (click)="removeFilter('dateFrom')" class="ml-1 opacity-60 hover:opacity-100">✕</button></span> }
          @if (filterDateTo())    { <span class="filter-chip">Jusqu'au: {{ filterDateTo() }} <button (click)="removeFilter('dateTo')" class="ml-1 opacity-60 hover:opacity-100">✕</button></span> }
        </div>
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
                <th class="table-header text-left">Facturier</th><th class="table-header text-left">FSP</th>
                <th class="table-header text-left">Code Transaction</th><th class="table-header text-left">Compte source</th>
                <th class="table-header text-left">Erreur</th><th class="table-header text-left">Traité par</th>
                <th class="table-header text-left">Date</th><th class="table-header text-left">Statut</th>
                <th class="table-header text-left">Action</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              @if (loadingWallet()) {
                @for (i of [1,2,3]; track i) { <tr>@for (j of [1,2,3,4,5,6,7,8,9,10,11]; track j) { <td class="table-cell"><div class="shimmer h-4 rounded w-16"></div></td> }</tr> }
              } @else if (pagedWallet().length === 0) {
                <tr><td colspan="11" class="text-center py-12 text-sm" style="color:var(--text-muted);">Aucun échec trouvé</td></tr>
              } @else {
                @for (f of pagedWallet(); track f.id) {
                  <tr class="table-row" [style]="f.resolved ? 'opacity:0.55;' : ''">
                    <td class="table-cell font-mono text-xs">{{ f.reference }}</td>
                    <td class="table-cell font-mono text-xs">{{ f.amount | number }}</td>
                    <td class="table-cell">@if (f.facturierName) { <span class="px-2 py-1 rounded-lg text-xs font-medium" style="background:rgba(26,143,160,0.1);color:var(--brand-teal);">{{ f.facturierName }}</span> } @else { <span class="text-xs" style="color:var(--text-muted);">—</span> }</td>
                    <td class="table-cell">@if (f.fspSolutionLabel) { <span class="px-2 py-1 rounded-lg text-xs" style="background:var(--surface-200);color:var(--text-secondary);">{{ f.fspSolutionLabel }}</span> } @else { <span class="text-xs" style="color:var(--text-muted);">—</span> }</td>
                    <td class="table-cell">@if (f.transactionCode) { <span class="font-mono text-xs px-2 py-1 rounded-lg" style="background:rgba(99,102,241,0.08);color:#6366f1;">{{ f.transactionCode }}</span> } @else { <span class="text-xs" style="color:var(--text-muted);">—</span> }</td>
                    <td class="table-cell">@if (f.sourceAccount) { <span class="font-mono text-xs px-2 py-1 rounded-lg" style="background:rgba(245,158,11,0.08);color:#b45309;">{{ f.sourceAccount }}</span> } @else { <span class="text-xs" style="color:var(--text-muted);">—</span> }</td>
                    <td class="table-cell"><span class="text-xs truncate max-w-40 block" style="color:#dc2626;" [title]="f.errorMessage">{{ f.errorMessage | slice:0:50 }}{{ f.errorMessage && f.errorMessage.length > 50 ? '…' : '' }}</span></td>
                    <td class="table-cell text-xs" style="color:var(--text-secondary);">{{ f.processedBy }}</td>
                    <td class="table-cell text-xs font-mono" style="color:var(--text-secondary);">{{ formatDate(f.failedAt) }}</td>
                    <td class="table-cell">
                      @if (f.resolved) { <span class="badge-success text-[10px]">✓ Résolu</span> }
                      @else { <span class="badge-failed text-[10px]">En attente</span> }
                    </td>
                    <td class="table-cell">
                      @if (!f.resolved) {
                        <button (click)="resolveWallet(f)" [disabled]="resolving() === f.id" class="text-xs px-3 py-1.5 rounded-lg font-semibold transition-all" style="background:rgba(16,185,129,0.1);color:#059669;border:1px solid rgba(16,185,129,0.2);">
                          @if (resolving() === f.id) { <svg class="w-3 h-3 animate-spin inline" fill="none" viewBox="0 0 24 24"><circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"/><path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/></svg> }
                          @else { Résoudre }
                        </button>
                      } @else { <span class="text-xs" style="color:var(--text-muted);">—</span> }
                    </td>
                  </tr>
                }
              }
            </tbody>
          </table>
        </div>
        @if (!loadingWallet() && filteredWallet().length > pageSize()) {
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
                <th class="table-header text-left">Code appro.</th><th class="table-header text-left">Order ID</th>
                <th class="table-header text-left">Erreur</th><th class="table-header text-left">Traité par</th>
                <th class="table-header text-left">Date</th><th class="table-header text-left">Statut</th>
                <th class="table-header text-left">Action</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              @if (loadingCarte()) {
                @for (i of [1,2,3]; track i) { <tr>@for (j of [1,2,3,4,5,6,7,8,9,10,11]; track j) { <td class="table-cell"><div class="shimmer h-4 rounded w-16"></div></td> }</tr> }
              } @else if (pagedCarte().length === 0) {
                <tr><td colspan="11" class="text-center py-12 text-sm" style="color:var(--text-muted);">Aucun échec trouvé</td></tr>
              } @else {
                @for (f of pagedCarte(); track f.id) {
                  <tr class="table-row" [style]="f.resolved ? 'opacity:0.55;' : ''">
                    <td class="table-cell font-mono text-xs">{{ f.reference }}</td>
                    <td class="table-cell font-mono text-xs">{{ f.amount | number }}</td>
                    <td class="table-cell">@if (f.facturierName) { <span class="px-2 py-1 rounded-lg text-xs font-medium" style="background:rgba(26,143,160,0.1);color:var(--brand-teal);">{{ f.facturierName }}</span> } @else { <span class="text-xs" style="color:var(--text-muted);">—</span> }</td>
                    <td class="table-cell">@if (f.pan) { <span class="font-mono text-xs px-2 py-1 rounded-lg" style="background:rgba(99,102,241,0.08);color:#6366f1;">{{ f.pan }}</span> } @else { <span class="text-xs" style="color:var(--text-muted);">—</span> }</td>
                    <td class="table-cell font-mono text-xs">{{ f.approvalCode || '—' }}</td>
                    <td class="table-cell font-mono text-xs">{{ f.orderId || '—' }}</td>
                    <td class="table-cell"><span class="text-xs truncate max-w-40 block" style="color:#dc2626;" [title]="f.errorMessage">{{ f.errorMessage | slice:0:50 }}{{ f.errorMessage && f.errorMessage.length > 50 ? '…' : '' }}</span></td>
                    <td class="table-cell text-xs" style="color:var(--text-secondary);">{{ f.processedBy }}</td>
                    <td class="table-cell text-xs font-mono" style="color:var(--text-secondary);">{{ formatDate(f.failedAt) }}</td>
                    <td class="table-cell">
                      @if (f.resolved) { <span class="badge-success text-[10px]">✓ Résolu</span> }
                      @else { <span class="badge-failed text-[10px]">En attente</span> }
                    </td>
                    <td class="table-cell">
                      @if (!f.resolved) {
                        <button (click)="resolveCarte(f)" [disabled]="resolving() === f.id" class="text-xs px-3 py-1.5 rounded-lg font-semibold transition-all" style="background:rgba(16,185,129,0.1);color:#059669;border:1px solid rgba(16,185,129,0.2);">
                          @if (resolving() === f.id) { <svg class="w-3 h-3 animate-spin inline" fill="none" viewBox="0 0 24 24"><circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"/><path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/></svg> }
                          @else { Résoudre }
                        </button>
                      } @else { <span class="text-xs" style="color:var(--text-muted);">—</span> }
                    </td>
                  </tr>
                }
              }
            </tbody>
          </table>
        </div>
        @if (!loadingCarte() && filteredCarte().length > pageSize()) {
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
                <th class="table-header text-left">Code autorisation</th><th class="table-header text-left">Erreur</th>
                <th class="table-header text-left">Traité par</th><th class="table-header text-left">Date</th>
                <th class="table-header text-left">Statut</th><th class="table-header text-left">Action</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              @if (loadingVirement()) {
                @for (i of [1,2,3]; track i) { <tr>@for (j of [1,2,3,4,5,6,7,8,9,10]; track j) { <td class="table-cell"><div class="shimmer h-4 rounded w-16"></div></td> }</tr> }
              } @else if (pagedVirement().length === 0) {
                <tr><td colspan="10" class="text-center py-12 text-sm" style="color:var(--text-muted);">Aucun échec virement trouvé</td></tr>
              } @else {
                @for (f of pagedVirement(); track f.id) {
                  <tr class="table-row" [style]="f.resolved ? 'opacity:0.55;' : ''">
                    <td class="table-cell font-mono text-xs">{{ f.reference }}</td>
                    <td class="table-cell font-mono text-xs">{{ f.amount | number }}</td>
                    <td class="table-cell">@if (f.facturierName) { <span class="px-2 py-1 rounded-lg text-xs font-medium" style="background:rgba(99,102,241,0.1);color:#6366f1;">{{ f.facturierName }}</span> } @else { <span class="text-xs" style="color:var(--text-muted);">—</span> }</td>
                    <td class="table-cell">@if (f.sourceAccount) { <span class="font-mono text-xs px-2 py-1 rounded-lg" style="background:rgba(245,158,11,0.08);color:#b45309;">{{ f.sourceAccount }}</span> } @else { <span class="text-xs" style="color:var(--text-muted);">—</span> }</td>
                    <td class="table-cell">@if (f.authorizationCode) { <span class="font-mono text-xs px-2 py-1 rounded-lg" style="background:rgba(99,102,241,0.08);color:#6366f1;">{{ f.authorizationCode }}</span> } @else { <span class="text-xs" style="color:var(--text-muted);">—</span> }</td>
                    <td class="table-cell"><span class="text-xs truncate max-w-40 block" style="color:#dc2626;" [title]="f.errorMessage">{{ f.errorMessage | slice:0:50 }}{{ f.errorMessage && f.errorMessage.length > 50 ? '…' : '' }}</span></td>
                    <td class="table-cell text-xs" style="color:var(--text-secondary);">{{ f.processedBy }}</td>
                    <td class="table-cell text-xs font-mono" style="color:var(--text-secondary);">{{ formatDate(f.failedAt) }}</td>
                    <td class="table-cell">
                      @if (f.resolved) { <span class="badge-success text-[10px]">✓ Résolu</span> }
                      @else { <span class="badge-failed text-[10px]">En attente</span> }
                    </td>
                    <td class="table-cell">
                      @if (!f.resolved) {
                        <button (click)="resolveVirement(f)" [disabled]="resolving() === f.id" class="text-xs px-3 py-1.5 rounded-lg font-semibold transition-all" style="background:rgba(16,185,129,0.1);color:#059669;border:1px solid rgba(16,185,129,0.2);">
                          @if (resolving() === f.id) { <svg class="w-3 h-3 animate-spin inline" fill="none" viewBox="0 0 24 24"><circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"/><path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/></svg> }
                          @else { Résoudre }
                        </button>
                      } @else { <span class="text-xs" style="color:var(--text-muted);">—</span> }
                    </td>
                  </tr>
                }
              }
            </tbody>
          </table>
        </div>
        @if (!loadingVirement() && filteredVirement().length > pageSize()) {
          <ng-container *ngTemplateOutlet="paginationTpl; context: { total: filteredVirement().length, page: virementPage(), tab: 'virement' }"></ng-container>
        }
      </div>
    }

    <!-- Pagination template -->
    <ng-template #paginationTpl let-total="total" let-page="page" let-tab="tab">
      <div class="flex items-center justify-between px-4 py-3" style="border-top:1px solid var(--card-border);">
        <span class="text-xs" style="color:var(--text-muted);">{{ (page-1)*pageSize()+1 }}–{{ min(page*pageSize(),total) }} sur {{ total }}</span>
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
        <select [ngModel]="pageSize()" (ngModelChange)="pageSize.set(+$event); onPageSizeChange()" class="select-field text-xs py-1 w-16">
          <option [value]="10">10</option><option [value]="25">25</option><option [value]="50">50</option>
        </select>
      </div>
    </ng-template>
  </div>
  `,
  styles: [`
    .filter-chip { display:inline-flex;align-items:center;padding:3px 10px;border-radius:999px;font-size:11px;font-weight:500;background:var(--surface-200);color:var(--text-secondary);border:1px solid var(--card-border); }
    .pagination-btn { min-width:28px;height:28px;padding:0 6px;border-radius:6px;font-size:12px;font-weight:500;border:1px solid var(--card-border);background:var(--surface-100);color:var(--text-secondary);transition:all 0.15s;display:flex;align-items:center;justify-content:center; }
    .pagination-btn:hover:not(:disabled) { background:var(--surface-200);color:var(--text-primary); }
    .pagination-btn-active { background:var(--brand-navy) !important;color:#fff !important;border-color:var(--brand-navy) !important; }
    .pagination-btn-disabled { opacity:0.35;cursor:not-allowed; }
  `]
})
export class FailedComponent implements OnInit {
  activeTab = signal<FailedTab>('wallet');

  walletFailed   = signal<FailedRegularisationResponse[]>([]);
  carteFailed    = signal<FailedRegularisationCarteResponse[]>([]);
  virementFailed = signal<FailedRegularisationVirementResponse[]>([]);

  loadingWallet   = signal(false);
  loadingCarte    = signal(false);
  loadingVirement = signal(false);
  resolving       = signal<number | null>(null);

  facturiers   = ['STEG', 'SONEDE', 'STA', 'TOPNET', 'CNTE'];
  fspSolutions = ['ENDACASH', 'WAFACASH', 'Zitouna Paiement'];

  // Draft filter state
  draftFacturier    = '';
  draftFsp          = '';
  draftPan          = '';
  draftSourceAccount = '';
  draftVirCompte    = '';
  draftVirAuthCode  = '';
  draftResolved     = '';
  draftSearch       = '';
  draftDateFrom     = '';
  draftDateTo       = '';

  // Applied filter signals
  filterFacturier    = signal('');
  filterFsp          = signal('');
  filterPan          = signal('');
  filterSourceAccount = signal('');
  filterVirAuthCode  = signal('');
  filterResolved     = signal('');
  filterSearch       = signal('');
  filterDateFrom     = signal('');
  filterDateTo       = signal('');

  walletPage   = signal(1);
  cartePage    = signal(1);
  virementPage = signal(1);
  pageSize     = signal(10);

  isAdmin = () => this.auth.isAdmin();

  hasActiveFilters = computed(() =>
    !!(this.filterFacturier() || this.filterFsp() || this.filterPan() ||
       this.filterSourceAccount() || this.filterVirAuthCode() ||
       this.filterResolved() || this.filterSearch() || this.filterDateFrom() || this.filterDateTo())
  );

  filteredWallet = computed(() => {
    const facturier = this.filterFacturier();
    const fsp       = this.filterFsp();
    const src       = this.filterSourceAccount();
    const resolved  = this.filterResolved();
    const search    = this.filterSearch().toLowerCase();
    const dateFrom  = this.filterDateFrom() ? new Date(this.filterDateFrom()) : null;
    const dateTo    = this.filterDateTo()   ? new Date(this.filterDateTo() + 'T23:59:59') : null;
    return this.walletFailed().filter(f => {
      if (facturier && f.facturierName !== facturier) return false;
      if (fsp && (f as any).fspSolutionLabel !== fsp) return false;
      if (src && !f.sourceAccount?.toLowerCase().includes(src.toLowerCase())) return false;
      if (resolved === 'true'  && !f.resolved) return false;
      if (resolved === 'false' &&  f.resolved) return false;
      if (dateFrom && f.failedAt && new Date(f.failedAt) < dateFrom) return false;
      if (dateTo   && f.failedAt && new Date(f.failedAt) > dateTo)   return false;
      if (search) return (
        f.reference?.toLowerCase().includes(search) ||
        f.errorMessage?.toLowerCase().includes(search) ||
        f.sourceAccount?.toLowerCase().includes(search)
      );
      return true;
    });
  });

  filteredCarte = computed(() => {
    const facturier = this.filterFacturier();
    const pan       = this.filterPan();
    const resolved  = this.filterResolved();
    const search    = this.filterSearch().toLowerCase();
    const dateFrom  = this.filterDateFrom() ? new Date(this.filterDateFrom()) : null;
    const dateTo    = this.filterDateTo()   ? new Date(this.filterDateTo() + 'T23:59:59') : null;
    return this.carteFailed().filter(f => {
      if (facturier && f.facturierName !== facturier) return false;
      if (pan && !f.pan?.includes(pan)) return false;
      if (resolved === 'true'  && !f.resolved) return false;
      if (resolved === 'false' &&  f.resolved) return false;
      if (dateFrom && f.failedAt && new Date(f.failedAt) < dateFrom) return false;
      if (dateTo   && f.failedAt && new Date(f.failedAt) > dateTo)   return false;
      if (search) return (
        f.reference?.toLowerCase().includes(search) ||
        f.errorMessage?.toLowerCase().includes(search) ||
        f.orderId?.toLowerCase().includes(search) ||
        f.pan?.toLowerCase().includes(search) ||
        f.approvalCode?.toLowerCase().includes(search)
      );
      return true;
    });
  });

  filteredVirement = computed(() => {
    const facturier = this.filterFacturier();
    const compte    = this.filterSourceAccount();
    const authCode  = this.filterVirAuthCode();
    const resolved  = this.filterResolved();
    const search    = this.filterSearch().toLowerCase();
    const dateFrom  = this.filterDateFrom() ? new Date(this.filterDateFrom()) : null;
    const dateTo    = this.filterDateTo()   ? new Date(this.filterDateTo() + 'T23:59:59') : null;
    return this.virementFailed().filter(f => {
      if (facturier && f.facturierName !== facturier) return false;
      if (compte && !f.sourceAccount?.toLowerCase().includes(compte.toLowerCase())) return false;
      if (authCode && !f.authorizationCode?.toLowerCase().includes(authCode.toLowerCase())) return false;
      if (resolved === 'true'  && !f.resolved) return false;
      if (resolved === 'false' &&  f.resolved) return false;
      if (dateFrom && f.failedAt && new Date(f.failedAt) < dateFrom) return false;
      if (dateTo   && f.failedAt && new Date(f.failedAt) > dateTo)   return false;
      if (search) return (
        f.reference?.toLowerCase().includes(search) ||
        f.errorMessage?.toLowerCase().includes(search) ||
        f.sourceAccount?.toLowerCase().includes(search) ||
        f.authorizationCode?.toLowerCase().includes(search)
      );
      return true;
    });
  });

  pagedWallet   = computed(() => { const s=(this.walletPage()-1)*this.pageSize();   return this.filteredWallet().slice(s, s+this.pageSize()); });
  pagedCarte    = computed(() => { const s=(this.cartePage()-1)*this.pageSize();    return this.filteredCarte().slice(s, s+this.pageSize()); });
  pagedVirement = computed(() => { const s=(this.virementPage()-1)*this.pageSize(); return this.filteredVirement().slice(s, s+this.pageSize()); });

  walletUnresolved   = computed(() => this.walletFailed().filter(f => !f.resolved).length);
  carteUnresolved    = computed(() => this.carteFailed().filter(f => !f.resolved).length);
  virementUnresolved = computed(() => this.virementFailed().filter(f => !f.resolved).length);
  totalUnresolved    = computed(() => this.walletUnresolved() + this.carteUnresolved() + this.virementUnresolved());
  totalResolved      = computed(() =>
    this.walletFailed().filter(f => f.resolved).length +
    this.carteFailed().filter(f => f.resolved).length +
    this.virementFailed().filter(f => f.resolved).length
  );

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
  }

  switchTab(tab: FailedTab) {
    this.activeTab.set(tab);
    this.walletPage.set(1); this.cartePage.set(1); this.virementPage.set(1);
    this.draftFsp = ''; this.draftPan = ''; this.draftSourceAccount = '';
    this.draftVirCompte = ''; this.draftVirAuthCode = '';
  }

  applyFilters() {
    this.filterFacturier.set(this.draftFacturier);
    this.filterFsp.set(this.draftFsp);
    this.filterResolved.set(this.draftResolved);
    this.filterPan.set(this.draftPan);
    this.filterSourceAccount.set(this.activeTab() === 'virement' ? this.draftVirCompte : this.draftSourceAccount);
    this.filterVirAuthCode.set(this.draftVirAuthCode);
    this.filterSearch.set(this.draftSearch);
    this.filterDateFrom.set(this.draftDateFrom);
    this.filterDateTo.set(this.draftDateTo);
    this.walletPage.set(1); this.cartePage.set(1); this.virementPage.set(1);
  }

  resetFilters() {
    this.draftFacturier = ''; this.draftFsp = ''; this.draftResolved = '';
    this.draftPan = ''; this.draftSourceAccount = ''; this.draftSearch = '';
    this.draftVirCompte = ''; this.draftVirAuthCode = '';
    this.draftDateFrom = ''; this.draftDateTo = '';
    this.filterFacturier.set(''); this.filterFsp.set(''); this.filterResolved.set('');
    this.filterPan.set(''); this.filterSourceAccount.set(''); this.filterSearch.set('');
    this.filterVirAuthCode.set(''); this.filterDateFrom.set(''); this.filterDateTo.set('');
    this.walletPage.set(1); this.cartePage.set(1); this.virementPage.set(1);
  }

  removeFilter(key: string) {
    switch (key) {
      case 'facturier':     this.draftFacturier = '';     this.filterFacturier.set('');     break;
      case 'fsp':           this.draftFsp = '';           this.filterFsp.set('');           break;
      case 'pan':           this.draftPan = '';           this.filterPan.set('');           break;
      case 'sourceAccount': this.draftSourceAccount = ''; this.filterSourceAccount.set(''); break;
      case 'virAuthCode':   this.draftVirAuthCode = '';   this.filterVirAuthCode.set('');   break;
      case 'resolved':      this.draftResolved = '';      this.filterResolved.set('');      break;
      case 'search':        this.draftSearch = '';        this.filterSearch.set('');        break;
      case 'dateFrom':      this.draftDateFrom = '';      this.filterDateFrom.set('');      break;
      case 'dateTo':        this.draftDateTo = '';        this.filterDateTo.set('');        break;
    }
    this.walletPage.set(1); this.cartePage.set(1); this.virementPage.set(1);
  }

  loadWallet() {
    this.loadingWallet.set(true);
    this.svc.getFailedRegularisations().subscribe({ next: d => { this.walletFailed.set(d); this.loadingWallet.set(false); }, error: () => this.loadingWallet.set(false) });
  }
  loadCarte() {
    this.loadingCarte.set(true);
    this.carteSvc.getFailedRegularisations().subscribe({ next: d => { this.carteFailed.set(d); this.loadingCarte.set(false); }, error: () => this.loadingCarte.set(false) });
  }
  loadVirement() {
    this.loadingVirement.set(true);
    this.virementSvc.getFailedRegularisations().subscribe({ next: d => { this.virementFailed.set(d); this.loadingVirement.set(false); }, error: () => this.loadingVirement.set(false) });
  }

  resolveWallet(f: FailedRegularisationResponse) {
    this.resolving.set(f.id);
    this.svc.resolveFailure(f.id).subscribe({
      next: () => { this.walletFailed.update(list => list.map(i => i.id === f.id ? { ...i, resolved: true } : i)); this.resolving.set(null); },
      error: () => this.resolving.set(null)
    });
  }
  resolveCarte(f: FailedRegularisationCarteResponse) {
    this.resolving.set(f.id);
    this.carteSvc.resolveFailure(f.id).subscribe({
      next: () => { this.carteFailed.update(list => list.map(i => i.id === f.id ? { ...i, resolved: true } : i)); this.resolving.set(null); },
      error: () => this.resolving.set(null)
    });
  }
  resolveVirement(f: FailedRegularisationVirementResponse) {
    this.resolving.set(f.id);
    this.virementSvc.resolveFailure(f.id).subscribe({
      next: () => { this.virementFailed.update(list => list.map(i => i.id === f.id ? { ...i, resolved: true } : i)); this.resolving.set(null); },
      error: () => this.resolving.set(null)
    });
  }

  exportCsv() {
    const tab = this.activeTab();
    let rows: string[][];
    let filename: string;
    if (tab === 'wallet') {
      const h = ['Référence','Montant','Facturier','FSP','Code Transaction','Compte Source','Erreur','Traité par','Date','Statut'];
      const d = this.filteredWallet().map(f => [f.reference??'',f.amount??'',f.facturierName??'',(f as any).fspSolutionLabel??'',(f as any).transactionCode??'',f.sourceAccount??'',f.errorMessage??'',f.processedBy??'',f.failedAt?new Date(f.failedAt).toLocaleString('fr-FR'):'',f.resolved?'Résolu':'En attente']);
      rows = [h, ...d]; filename = `echecs_wallet_${new Date().toISOString().slice(0,10)}.csv`;
    } else if (tab === 'carte') {
      const h = ['Référence','Montant','Facturier','PAN','Order ID','Code approbation','Erreur','Traité par','Date','Statut'];
      const d = this.filteredCarte().map(f => [f.reference??'',f.amount??'',f.facturierName??'',f.pan??'',f.orderId??'',f.approvalCode??'',f.errorMessage??'',f.processedBy??'',f.failedAt?new Date(f.failedAt).toLocaleString('fr-FR'):'',f.resolved?'Résolu':'En attente']);
      rows = [h, ...d]; filename = `echecs_carte_${new Date().toISOString().slice(0,10)}.csv`;
    } else {
      const h = ['Référence','Montant','Facturier','Compte Source','Code Autorisation','Erreur','Traité par','Date','Statut'];
      const d = this.filteredVirement().map(f => [f.reference??'',f.amount??'',f.facturierName??'',f.sourceAccount??'',f.authorizationCode??'',f.errorMessage??'',f.processedBy??'',f.failedAt?new Date(f.failedAt).toLocaleString('fr-FR'):'',f.resolved?'Résolu':'En attente']);
      rows = [h, ...d]; filename = `echecs_virement_${new Date().toISOString().slice(0,10)}.csv`;
    }
    const csv = '\uFEFF' + rows.map(r => r.map(c => `"${String(c).replace(/"/g,'""')}"`).join(';')).join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = filename; a.click();
    URL.revokeObjectURL(url);
  }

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

  formatDate(d: string): string {
    if (!d) return '—';
    return new Date(d).toLocaleString('fr-FR', { day:'2-digit', month:'2-digit', year:'2-digit', hour:'2-digit', minute:'2-digit' });
  }
}
