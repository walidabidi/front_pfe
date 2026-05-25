import { Component, signal, computed, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { HelpdeskService } from '../../core/services/helpdesk.service';
import { AuthService } from '../../core/services/auth.service';
import { HelpdeskTicketResponse } from '../../core/models/models';

type FilterType   = 'ALL' | 'CARTE' | 'WALLET';
type FilterStatus = 'ALL' | 'SUCCESS' | 'FAILED';

const PAGE_SIZE = 10;

@Component({
  selector: 'app-helpdesk',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  styles: [`
    :host { display: block; }

    /* ── Table ── */
    .hd-table { width:100%; border-collapse:separate; border-spacing:0; }
    .hd-table thead tr { background:var(--surface-50); }
    .hd-table thead th {
      padding:10px 14px; font-size:10px; font-weight:700;
      text-transform:uppercase; letter-spacing:.06em; color:var(--text-muted);
      white-space:nowrap; border-bottom:1px solid var(--card-border);
      cursor:pointer; user-select:none; transition:color .15s; text-align:left;
    }
    .hd-table thead th:hover { color:var(--text-secondary); }
    .hd-table thead th.sort-active { color:var(--brand-navy); }
    .hd-table tbody tr { transition:background .15s; cursor:pointer; }
    .hd-table tbody tr:hover { background:var(--surface-100); }
    .hd-table tbody tr.row-expanded { background:rgba(26,143,160,.04); }
    .hd-table tbody tr.row-expanded td { border-bottom:none; }
    .hd-table td {
      padding:10px 14px; font-size:12.5px; color:var(--text-primary);
      border-bottom:1px solid var(--card-border); vertical-align:middle;
    }

    /* ── Expand row ── */
    .expand-row td { padding:0; border-bottom:1px solid var(--card-border); }
    .expand-inner {
      padding:16px 20px 20px; background:var(--surface-100);
      animation:slideDown .18s ease-out;
    }
    @keyframes slideDown {
      from { opacity:0; transform:translateY(-4px); }
      to   { opacity:1; transform:translateY(0); }
    }

    /* ── Type badges ── */
    .hd-badge {
      display:inline-flex; align-items:center;
      padding:2px 8px; border-radius:99px;
      font-size:10px; font-weight:700; letter-spacing:.04em; text-transform:uppercase;
    }
    .hd-badge-carte  { background:rgba(99,102,241,.1);  color:#6366f1;          border:1px solid rgba(99,102,241,.2); }
    .hd-badge-wallet { background:rgba(26,143,160,.1);  color:var(--brand-teal);border:1px solid rgba(26,143,160,.2); }

    /* ── Filter chips ── */
    .filter-chip { display:inline-flex;align-items:center;padding:3px 10px;border-radius:999px;font-size:11px;font-weight:500;background:var(--surface-200);color:var(--text-secondary);border:1px solid var(--card-border); }

    /* ── Pagination ── */
    .pagination-btn { min-width:28px;height:28px;padding:0 6px;border-radius:6px;font-size:12px;font-weight:500;border:1px solid var(--card-border);background:var(--surface-100);color:var(--text-secondary);transition:all 0.15s;display:flex;align-items:center;justify-content:center; }
    .pagination-btn:hover:not(:disabled) { background:var(--surface-200);color:var(--text-primary); }
    .pagination-btn-active { background:var(--brand-navy) !important;color:#fff !important;border-color:var(--brand-navy) !important; }
    .pagination-btn-disabled { opacity:.35;cursor:not-allowed; }

    /* ── Detail section label ── */
    .sep { font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:.07em;color:var(--text-muted);margin-bottom:10px;display:flex;align-items:center;gap:8px; }
    .sep::after { content:'';flex:1;height:1px;background:var(--card-border); }
    .dc { display:flex;flex-direction:column;gap:3px; }
    .dc-label { font-size:10px;font-weight:600;text-transform:uppercase;letter-spacing:.05em;color:var(--text-muted); }
    .dc-value { font-size:12.5px;color:var(--text-primary);word-break:break-all; }
  `],
  template: `
  <div class="p-8 animate-fade-in">

    <!-- ══════════════════ HEADER ══════════════════ -->
    <div class="mb-6 flex items-center justify-between">
      <div>
        <p class="page-label">Traçabilité</p>
        <h1 class="page-title">Help Desk</h1>
        <p class="text-sm mt-1" style="color:var(--text-muted);">Tickets associés aux régularisations unitaires · CARTE &amp; WALLET</p>
      </div>
      <div class="flex gap-2">
        <span class="badge-failed">{{ failedCountAll() }} échoués</span>
        <span class="badge-success">{{ successCountAll() }} succès</span>
      </div>
    </div>

    <!-- ══════════════════ TABS TYPE ══════════════════ -->
    <div class="flex gap-1 mb-5 p-1 rounded-xl w-fit" style="background:var(--surface-200);border:1px solid var(--card-border);">

      <button (click)="setType('ALL')"
              class="px-5 py-2 rounded-lg text-sm font-semibold transition-all duration-200 flex items-center gap-2"
              [style]="filterType()==='ALL' ? 'background:var(--brand-navy);color:#fff;' : 'color:var(--text-secondary);'">
        <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 10h16M4 14h16M4 18h16"/>
        </svg>
        Tous
        <span class="min-w-[20px] h-5 px-1.5 rounded-full text-[10px] font-bold flex items-center justify-center"
              [style]="filterType()==='ALL'
                ? 'background:rgba(255,255,255,.2);color:#fff;'
                : 'background:rgba(100,116,139,.12);color:var(--text-secondary);'">
          {{ allTickets().length }}
        </span>
      </button>

      <button (click)="setType('WALLET')"
              class="px-5 py-2 rounded-lg text-sm font-semibold transition-all duration-200 flex items-center gap-2"
              [style]="filterType()==='WALLET' ? 'background:var(--brand-teal);color:#fff;' : 'color:var(--text-secondary);'">
        <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2z"/>
        </svg>
        Wallet
        <span class="min-w-[20px] h-5 px-1.5 rounded-full text-[10px] font-bold flex items-center justify-center"
              [style]="filterType()==='WALLET'
                ? 'background:rgba(255,255,255,.2);color:#fff;'
                : 'background:rgba(26,143,160,.12);color:var(--brand-teal);'">
          {{ walletCount() }}
        </span>
      </button>

      <button (click)="setType('CARTE')"
              class="px-5 py-2 rounded-lg text-sm font-semibold transition-all duration-200 flex items-center gap-2"
              [style]="filterType()==='CARTE' ? 'background:#6366f1;color:#fff;' : 'color:var(--text-secondary);'">
        <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z"/>
        </svg>
        Carte
        <span class="min-w-[20px] h-5 px-1.5 rounded-full text-[10px] font-bold flex items-center justify-center"
              [style]="filterType()==='CARTE'
                ? 'background:rgba(255,255,255,.2);color:#fff;'
                : 'background:rgba(99,102,241,.12);color:#6366f1;'">
          {{ carteCount() }}
        </span>
      </button>
    </div>

    <!-- ══════════════════ FILTRES ══════════════════ -->
    <div class="card mb-6">
      <div class="flex flex-wrap gap-3 items-end">

        <div>
          <label class="block text-xs font-semibold uppercase tracking-wider mb-1" style="color:var(--text-secondary);">N° Ticket</label>
          <input type="text"
                 [value]="searchTicketNumber()"
                 (input)="searchTicketNumber.set($any($event.target).value)"
                 class="input-field w-36 font-mono" placeholder="1234…"/>
        </div>

        <div>
          <label class="block text-xs font-semibold uppercase tracking-wider mb-1" style="color:var(--text-secondary);">Référence</label>
          <input type="text"
                 [value]="searchReference()"
                 (input)="searchReference.set($any($event.target).value)"
                 class="input-field w-40 font-mono" placeholder="Réf. facture…"/>
        </div>

        <!-- Facturier → select dynamique -->
        <div>
          <label class="block text-xs font-semibold uppercase tracking-wider mb-1" style="color:var(--text-secondary);">Facturier</label>
          <div class="relative">
            <select [value]="searchFacturier()"
                    (change)="searchFacturier.set($any($event.target).value)"
                    class="select-field w-40">
              <option value="">Tous</option>
              @for (f of facturierList(); track f) {
                <option [value]="f">{{ f }}</option>
              }
            </select>
            <svg class="absolute right-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 pointer-events-none"
                 style="color:var(--text-muted);" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7"/>
            </svg>
          </div>
        </div>

        <!-- Traité par → select dynamique -->
        <div>
          <label class="block text-xs font-semibold uppercase tracking-wider mb-1" style="color:var(--text-secondary);">Traité par</label>
          <div class="relative">
            <select [value]="searchCreatedBy()"
                    (change)="searchCreatedBy.set($any($event.target).value)"
                    class="select-field w-40">
              <option value="">Tous</option>
              @for (u of createdByList(); track u) {
                <option [value]="u">{{ u }}</option>
              }
            </select>
            <svg class="absolute right-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 pointer-events-none"
                 style="color:var(--text-muted);" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7"/>
            </svg>
          </div>
        </div>

        <div>
          <label class="block text-xs font-semibold uppercase tracking-wider mb-1" style="color:var(--text-secondary);">Statut</label>
          <div class="relative">
            <select [value]="filterStatus()"
                    (change)="filterStatus.set($any($event.target).value)"
                    class="select-field w-36">
              <option value="ALL">Tous</option>
              <option value="SUCCESS">Succès</option>
              <option value="FAILED">Échoués</option>
            </select>
            <svg class="absolute right-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 pointer-events-none"
                 style="color:var(--text-muted);" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7"/>
            </svg>
          </div>
        </div>

        <div class="flex gap-2 items-end">
          <button (click)="load()" [disabled]="loading()" class="btn-primary text-xs flex items-center gap-1.5">
            <svg class="w-3.5 h-3.5" [class.animate-spin]="loading()" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"/>
            </svg>
            Appliquer
          </button>
          <button (click)="resetFilters()" class="btn-secondary text-xs">Réinitialiser</button>
          <button (click)="exportCsv()" [disabled]="filteredTickets().length===0" class="btn-secondary text-xs flex items-center gap-1.5">
            <svg class="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"/>
            </svg>
            CSV
          </button>
          <button (click)="exportJson()" [disabled]="filteredTickets().length===0" class="btn-secondary text-xs flex items-center gap-1.5">
            <svg class="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4"/>
            </svg>
            JSON
          </button>
        </div>
      </div>

      <!-- Active filter chips -->
      @if (hasActiveFilters()) {
        <div class="flex flex-wrap gap-2 mt-3 pt-3" style="border-top:1px solid var(--card-border);">
          @if (searchTicketNumber()) {
            <span class="filter-chip">N° Ticket: {{ searchTicketNumber() }}
              <button (click)="searchTicketNumber.set('')" class="ml-1 opacity-60 hover:opacity-100">✕</button>
            </span>
          }
          @if (searchReference()) {
            <span class="filter-chip">Réf: {{ searchReference() }}
              <button (click)="searchReference.set('')" class="ml-1 opacity-60 hover:opacity-100">✕</button>
            </span>
          }
          @if (searchFacturier()) {
            <span class="filter-chip">Facturier: {{ searchFacturier() }}
              <button (click)="searchFacturier.set('')" class="ml-1 opacity-60 hover:opacity-100">✕</button>
            </span>
          }
          @if (searchCreatedBy()) {
            <span class="filter-chip">Traité par: {{ searchCreatedBy() }}
              <button (click)="searchCreatedBy.set('')" class="ml-1 opacity-60 hover:opacity-100">✕</button>
            </span>
          }
          @if (filterStatus() !== 'ALL') {
            <span class="filter-chip">{{ filterStatus() === 'SUCCESS' ? '✓ Succès' : '✗ Échoués' }}
              <button (click)="filterStatus.set('ALL')" class="ml-1 opacity-60 hover:opacity-100">✕</button>
            </span>
          }
          @if (filterType() !== 'ALL') {
            <span class="filter-chip">Type: {{ filterType() }}
              <button (click)="setType('ALL')" class="ml-1 opacity-60 hover:opacity-100">✕</button>
            </span>
          }
        </div>
      }
    </div>

    <!-- ══════════════════ ERREUR ══════════════════ -->
    @if (error()) {
      <div class="flex items-center gap-3 px-4 py-3 rounded-xl text-sm mb-6"
           style="background:rgba(239,68,68,.06);border:1px solid rgba(239,68,68,.18);color:#dc2626;">
        <svg class="w-4 h-4 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/>
        </svg>
        {{ error() }}
      </div>
    }

    <!-- ══════════════════ TABLE ══════════════════ -->
    <div class="card p-0 overflow-hidden">
      <div class="overflow-x-auto">
        <table class="hd-table">
          <thead class="sticky top-0" style="background:var(--surface-50);border-bottom:1px solid var(--card-border);">
            <tr>
              <th (click)="sortBy('ticketNumber')" [class.sort-active]="sortCol()==='ticketNumber'" style="min-width:140px;">
                N° Ticket <span style="margin-left:3px;opacity:.5;">{{ sortIcon('ticketNumber') }}</span>
              </th>
              <th (click)="sortBy('type')" [class.sort-active]="sortCol()==='type'" style="min-width:85px;">
                Type <span style="margin-left:3px;opacity:.5;">{{ sortIcon('type') }}</span>
              </th>
              <th (click)="sortBy('status')" [class.sort-active]="sortCol()==='status'" style="min-width:95px;">
                Statut <span style="margin-left:3px;opacity:.5;">{{ sortIcon('status') }}</span>
              </th>
              <th (click)="sortBy('reference')" [class.sort-active]="sortCol()==='reference'" style="min-width:130px;">
                Référence <span style="margin-left:3px;opacity:.5;">{{ sortIcon('reference') }}</span>
              </th>
              <th (click)="sortBy('amount')" [class.sort-active]="sortCol()==='amount'" style="min-width:90px;">
                Montant <span style="margin-left:3px;opacity:.5;">{{ sortIcon('amount') }}</span>
              </th>
              <th (click)="sortBy('facturierName')" [class.sort-active]="sortCol()==='facturierName'" style="min-width:110px;">
                Facturier <span style="margin-left:3px;opacity:.5;">{{ sortIcon('facturierName') }}</span>
              </th>
              <th style="min-width:150px;">Détails spécifiques</th>
              <th (click)="sortBy('createdBy')" [class.sort-active]="sortCol()==='createdBy'" style="min-width:110px;">
                Traité par <span style="margin-left:3px;opacity:.5;">{{ sortIcon('createdBy') }}</span>
              </th>
              <th (click)="sortBy('createdAt')" [class.sort-active]="sortCol()==='createdAt'" style="min-width:120px;">
                Date <span style="margin-left:3px;opacity:.5;">{{ sortIcon('createdAt') }}</span>
              </th>
              <th style="width:38px;"></th>
            </tr>
          </thead>
          <tbody>
            @if (loading()) {
              @for (i of [1,2,3,4,5]; track i) {
                <tr>
                  @for (j of [1,2,3,4,5,6,7,8,9,10]; track j) {
                    <td class="table-cell"><div class="shimmer h-4 rounded w-16"></div></td>
                  }
                </tr>
              }
            } @else if (pagedTickets().length === 0) {
              <tr>
                <td colspan="10" class="text-center py-16">
                  <div class="flex flex-col items-center gap-4">
                    <div class="w-16 h-16 rounded-2xl flex items-center justify-center"
                         style="background:rgba(26,143,160,.08);border:1px solid rgba(26,143,160,.15);">
                      <svg class="w-8 h-8" style="color:rgba(26,143,160,.4);" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.3"
                              d="M15 5v2m0 4v2m0 4v2M5 5a2 2 0 00-2 2v3a2 2 0 110 4v3a2 2 0 002 2h14a2 2 0 002-2v-3a2 2 0 110-4V7a2 2 0 00-2-2H5z"/>
                      </svg>
                    </div>
                    <div>
                      <p class="font-bold text-sm" style="color:var(--text-primary);">Aucun ticket trouvé</p>
                      <p class="text-xs mt-1" style="color:var(--text-muted);">
                        @if (hasActiveFilters()) { Modifiez vos filtres pour voir d'autres résultats. }
                        @else { Les tickets apparaissent lors des régularisations avec un N° de ticket saisi. }
                      </p>
                    </div>
                    @if (hasActiveFilters()) {
                      <button (click)="resetFilters()" class="btn-secondary text-xs">Réinitialiser les filtres</button>
                    }
                  </div>
                </td>
              </tr>
            } @else {
              @for (t of pagedTickets(); track t.id) {

                <tr [class.row-expanded]="expandedId()===t.id" (click)="toggleExpand(t.id)">
                  <td>
                    <span class="font-mono text-xs font-bold" style="color:var(--text-primary);">{{ t.ticketNumber }}</span>
                  </td>
                  <td>
                    <span [class]="'hd-badge hd-badge-' + t.type.toLowerCase()">{{ t.type }}</span>
                  </td>
                  <td>
                    @if (t.status === 'SUCCESS') {
                      <span class="badge-success text-[10px]">✓ Succès</span>
                    } @else {
                      <span class="badge-failed text-[10px]">✗ Échoué</span>
                    }
                  </td>
                  <td>
                    <span class="font-mono text-xs" style="color:var(--brand-navy);">{{ t.reference }}</span>
                  </td>
                  <td>
                    <span class="font-mono text-xs font-semibold">{{ t.amount }} DT</span>
                  </td>
                  <td>
                    @if (t.facturierName) {
                      <span class="px-2 py-1 rounded-lg text-xs font-medium"
                            style="background:rgba(26,143,160,.1);color:var(--brand-teal);">{{ t.facturierName }}</span>
                    } @else {
                      <span class="text-xs" style="color:var(--text-muted);">—</span>
                    }
                  </td>
                  <td>
                    @if (t.type === 'CARTE') {
                      <div class="flex flex-col gap-0.5">
                        @if (t.pan) {
                          <span class="font-mono text-xs px-1.5 py-0.5 rounded"
                                style="background:rgba(99,102,241,.08);color:#6366f1;">{{ t.pan }}</span>
                        }
                        @if (t.approvalCode) {
                          <span class="text-[11px]" style="color:var(--text-muted);">Appro: {{ t.approvalCode }}</span>
                        }
                        @if (!t.pan && !t.approvalCode) {
                          <span class="text-xs" style="color:var(--text-muted);">—</span>
                        }
                      </div>
                    } @else {
                      <div class="flex flex-col gap-0.5">
                        @if (t.fspSolutionLabel) {
                          <span class="px-1.5 py-0.5 rounded text-xs"
                                style="background:var(--surface-200);color:var(--text-secondary);">{{ t.fspSolutionLabel }}</span>
                        }
                        @if (t.transactionCode) {
                          <span class="font-mono text-xs px-1.5 py-0.5 rounded"
                                style="background:rgba(99,102,241,.08);color:#6366f1;">TX: {{ t.transactionCode }}</span>
                        }
                        @if (!t.fspSolutionLabel && !t.transactionCode) {
                          <span class="text-xs" style="color:var(--text-muted);">—</span>
                        }
                      </div>
                    }
                  </td>
                  <td class="text-xs" style="color:var(--text-secondary);">{{ t.createdBy }}</td>
                  <td class="text-xs font-mono" style="color:var(--text-secondary);">{{ formatDate(t.createdAt) }}</td>
                  <td class="text-center">
                    <svg class="w-3.5 h-3.5 inline-block transition-transform duration-200"
                         [style.transform]="expandedId()===t.id ? 'rotate(180deg)' : 'rotate(0)'"
                         style="color:var(--text-muted);" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M19 9l-7 7-7-7"/>
                    </svg>
                  </td>
                </tr>

                @if (expandedId() === t.id) {
                  <tr class="expand-row">
                    <td colspan="10">
                      <div class="expand-inner">

                        <p class="sep">Informations générales</p>
                        <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 mb-4">
                          <div class="dc"><span class="dc-label">Référence</span><span class="dc-value font-mono">{{ t.reference }}</span></div>
                          <div class="dc"><span class="dc-label">Montant</span><span class="dc-value font-mono">{{ t.amount }} DT</span></div>
                          <div class="dc"><span class="dc-label">Facturier</span><span class="dc-value">{{ t.facturierName || '—' }}</span></div>
                          <div class="dc"><span class="dc-label">Traité par</span><span class="dc-value">{{ t.createdBy }}</span></div>
                          <div class="dc"><span class="dc-label">Date</span><span class="dc-value">{{ formatDateFull(t.createdAt) }}</span></div>
                          <div class="dc"><span class="dc-label">ID interne</span><span class="dc-value font-mono">#{{ t.id }}</span></div>
                        </div>

                        @if (t.status === 'FAILED' && t.errorMessage) {
                          <div class="flex items-start gap-2.5 px-4 py-3 rounded-xl mb-4 text-xs"
                               style="background:rgba(239,68,68,.06);border:1px solid rgba(239,68,68,.18);color:#dc2626;">
                            <svg class="w-3.5 h-3.5 mt-0.5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/>
                            </svg>
                            <span><strong>Erreur :</strong> {{ t.errorMessage }}</span>
                          </div>
                        }

                        @if (t.type === 'CARTE') {
                          <p class="sep" style="color:rgba(99,102,241,.6);">Détails carte bancaire (ClicToPay)</p>
                          <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
                            <div class="dc"><span class="dc-label">PAN</span><span class="dc-value font-mono">{{ t.pan || '—' }}</span></div>
                            <div class="dc"><span class="dc-label">Code approbation</span><span class="dc-value font-mono">{{ t.approvalCode || '—' }}</span></div>
                            <div class="dc"><span class="dc-label">Montant déposé (millimes)</span><span class="dc-value font-mono">{{ t.depositedAmount ?? '—' }}</span></div>
                            <div class="dc"><span class="dc-label">Order ID</span><span class="dc-value font-mono text-xs">{{ t.orderId || '—' }}</span></div>
                          </div>
                        }

                        @if (t.type === 'WALLET') {
                          <p class="sep" style="color:rgba(26,143,160,.6);">Détails wallet</p>
                          <div class="grid grid-cols-2 sm:grid-cols-3 gap-3">
                            <div class="dc"><span class="dc-label">FSP Solution</span><span class="dc-value">{{ t.fspSolutionLabel || '—' }}</span></div>
                            <div class="dc"><span class="dc-label">Code transaction</span><span class="dc-value font-mono">{{ t.transactionCode || '—' }}</span></div>
                            <div class="dc"><span class="dc-label">Compte source</span><span class="dc-value font-mono">{{ t.sourceAccount || '—' }}</span></div>
                          </div>
                        }

                      </div>
                    </td>
                  </tr>
                }

              }
            }
          </tbody>
        </table>
      </div>

      <!-- ── Pagination ── -->
      @if (!loading() && filteredTickets().length > pageSize) {
        <div class="flex items-center justify-between px-4 py-3" style="border-top:1px solid var(--card-border);">
          <span class="text-xs" style="color:var(--text-muted);">
            {{ rangeStart() }}–{{ rangeEnd() }} sur {{ filteredTickets().length }}
          </span>
          <div class="flex items-center gap-1">
            <button (click)="goToPage(1)" [disabled]="currentPage()===1"
                    class="pagination-btn" [class.pagination-btn-disabled]="currentPage()===1">«</button>
            <button (click)="goToPage(currentPage()-1)" [disabled]="currentPage()===1"
                    class="pagination-btn" [class.pagination-btn-disabled]="currentPage()===1">‹</button>
            @for (p of pageNumbers(); track p) {
              @if (p === -1) { <span class="px-1 text-xs" style="color:var(--text-muted);">…</span> }
              @else {
                <button (click)="goToPage(p)" class="pagination-btn"
                        [class.pagination-btn-active]="p === currentPage()">{{ p }}</button>
              }
            }
            <button (click)="goToPage(currentPage()+1)" [disabled]="currentPage()===totalPages()"
                    class="pagination-btn" [class.pagination-btn-disabled]="currentPage()===totalPages()">›</button>
            <button (click)="goToPage(totalPages())" [disabled]="currentPage()===totalPages()"
                    class="pagination-btn" [class.pagination-btn-disabled]="currentPage()===totalPages()">»</button>
          </div>
          <span class="text-xs" style="color:var(--text-muted);">{{ pageSize }} / page</span>
        </div>
      }
    </div>

  </div>
  `
})
export class HelpdeskComponent implements OnInit {

  // Exposée comme propriété simple pour le template (pas de signal sur une constante)
  readonly pageSize = PAGE_SIZE;

  // ── State signals ──────────────────────────────────────────────────────────
  allTickets  = signal<HelpdeskTicketResponse[]>([]);
  loading     = signal(false);
  error       = signal('');
  expandedId  = signal<number | null>(null);

  // Tous les filtres sont des signals → le computed se re-déclenche automatiquement
  searchTicketNumber = signal('');
  searchReference    = signal('');
  searchFacturier    = signal('');
  searchCreatedBy    = signal('');
  filterType         = signal<FilterType>('ALL');
  filterStatus       = signal<FilterStatus>('ALL');

  sortCol     = signal<keyof HelpdeskTicketResponse | ''>('createdAt');
  sortDir     = signal<'asc' | 'desc'>('desc');
  currentPage = signal(1);

  // ── Listes dynamiques pour les select boxes ────────────────────────────────
  facturierList = computed(() =>
    [...new Set(
      this.allTickets()
        .map(t => t.facturierName)
        .filter((f): f is string => !!f)
    )].sort()
  );

  createdByList = computed(() =>
    [...new Set(
      this.allTickets()
        .map(t => t.createdBy)
        .filter((u): u is string => !!u)
    )].sort()
  );

  // ── Computed filtré + trié ─────────────────────────────────────────────────
  filteredTickets = computed(() => {
    let list = this.allTickets();

    // Filtre type
    if (this.filterType() !== 'ALL')   list = list.filter(t => t.type   === this.filterType());
    // Filtre statut
    if (this.filterStatus() !== 'ALL') list = list.filter(t => t.status === this.filterStatus());

    // Filtres texte / select
    const q1 = this.searchTicketNumber().trim().toLowerCase();
    const q2 = this.searchReference().trim().toLowerCase();
    const q3 = this.searchFacturier().trim().toLowerCase();
    const q4 = this.searchCreatedBy().trim().toLowerCase();

    if (q1) list = list.filter(t => t.ticketNumber.toLowerCase().includes(q1));
    if (q2) list = list.filter(t => t.reference.toLowerCase().includes(q2));
    if (q3) list = list.filter(t => (t.facturierName ?? '').toLowerCase().includes(q3));
    if (q4) list = list.filter(t => t.createdBy.toLowerCase().includes(q4));

    // Tri
    const col = this.sortCol();
    const dir = this.sortDir();
    if (col) {
      list = [...list].sort((a, b) => {
        const av = (a as any)[col] ?? '';
        const bv = (b as any)[col] ?? '';
        const cmp = typeof av === 'string'
          ? av.localeCompare(bv)
          : av < bv ? -1 : av > bv ? 1 : 0;
        return dir === 'asc' ? cmp : -cmp;
      });
    }
    return list;
  });

  // ── Compteurs ──────────────────────────────────────────────────────────────
  walletCount     = computed(() => this.allTickets().filter(t => t.type === 'WALLET').length);
  carteCount      = computed(() => this.allTickets().filter(t => t.type === 'CARTE').length);
  successCountAll = computed(() => this.allTickets().filter(t => t.status === 'SUCCESS').length);
  failedCountAll  = computed(() => this.allTickets().filter(t => t.status === 'FAILED').length);

  // ── Pagination ─────────────────────────────────────────────────────────────
  totalPages  = computed(() => Math.max(1, Math.ceil(this.filteredTickets().length / PAGE_SIZE)));
  pagedTickets = computed(() => {
    const from = (this.currentPage() - 1) * PAGE_SIZE;
    return this.filteredTickets().slice(from, from + PAGE_SIZE);
  });
  rangeStart = computed(() => Math.min((this.currentPage() - 1) * PAGE_SIZE + 1, this.filteredTickets().length));
  rangeEnd   = computed(() => Math.min(this.currentPage() * PAGE_SIZE, this.filteredTickets().length));

  pageNumbers = computed((): number[] => {
    const total = this.totalPages();
    const cur   = this.currentPage();
    if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
    const pages: number[] = [1];
    if (cur > 3) pages.push(-1);
    for (let p = Math.max(2, cur - 1); p <= Math.min(total - 1, cur + 1); p++) pages.push(p);
    if (cur < total - 2) pages.push(-1);
    pages.push(total);
    return pages;
  });

  hasActiveFilters = computed(() =>
    !!this.searchTicketNumber() || !!this.searchReference() ||
    !!this.searchFacturier()    || !!this.searchCreatedBy() ||
    this.filterType()   !== 'ALL' || this.filterStatus() !== 'ALL'
  );

  constructor(private hdSvc: HelpdeskService, private auth: AuthService) {}

  ngOnInit() { this.load(); }

  load() {
    this.loading.set(true);
    this.error.set('');
    this.hdSvc.getAll().subscribe({
      next:  data => { this.allTickets.set(data ?? []); this.loading.set(false); this.currentPage.set(1); },
      error: e    => { this.error.set(e?.error?.message ?? 'Erreur de chargement'); this.loading.set(false); }
    });
  }

  setType(t: FilterType) {
    this.filterType.set(t);
    this.currentPage.set(1);
  }

  resetFilters() {
    this.searchTicketNumber.set('');
    this.searchReference.set('');
    this.searchFacturier.set('');
    this.searchCreatedBy.set('');
    this.filterType.set('ALL');
    this.filterStatus.set('ALL');
    this.currentPage.set(1);
  }

  sortBy(col: keyof HelpdeskTicketResponse) {
    if (this.sortCol() === col) {
      this.sortDir.set(this.sortDir() === 'asc' ? 'desc' : 'asc');
    } else {
      this.sortCol.set(col);
      this.sortDir.set('asc');
    }
    this.currentPage.set(1);
  }

  sortIcon(col: string): string {
    if (this.sortCol() !== col) return '⇅';
    return this.sortDir() === 'asc' ? '↑' : '↓';
  }

  goToPage(p: number) {
    if (p >= 1 && p <= this.totalPages()) {
      this.currentPage.set(p);
      this.expandedId.set(null);
    }
  }

  toggleExpand(id: number) {
    this.expandedId.set(this.expandedId() === id ? null : id);
  }

  exportCsv() {
    const rows = this.filteredTickets();
    const headers = ['ID','N° Ticket','Type','Statut','Référence','Montant','Facturier',
      'PAN','Code Approbation','Order ID','Montant Déposé',
      'FSP Solution','Code Transaction','Compte Source','Message Erreur','Traité par','Date'];
    const esc = (v: any) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const lines = [
      headers.map(esc).join(';'),
      ...rows.map(t => [
        t.id, t.ticketNumber, t.type, t.status, t.reference, t.amount, t.facturierName ?? '',
        t.pan ?? '', t.approvalCode ?? '', t.orderId ?? '', t.depositedAmount ?? '',
        t.fspSolutionLabel ?? '', t.transactionCode ?? '', t.sourceAccount ?? '',
        t.errorMessage ?? '', t.createdBy, t.createdAt
      ].map(esc).join(';'))
    ];
    this.dl('\uFEFF' + lines.join('\r\n'), `helpdesk_${this.stamp()}.csv`, 'text/csv;charset=utf-8;');
  }

  exportJson() {
    this.dl(JSON.stringify(this.filteredTickets(), null, 2), `helpdesk_${this.stamp()}.json`, 'application/json');
  }

  private dl(content: string, filename: string, mime: string) {
    const a = Object.assign(document.createElement('a'), {
      href: URL.createObjectURL(new Blob([content], { type: mime })),
      download: filename
    });
    a.click();
    URL.revokeObjectURL(a.href);
  }

  private stamp() { return new Date().toISOString().slice(0, 10); }

  formatDate(d: string): string {
    if (!d) return '—';
    try {
      return new Date(d).toLocaleString('fr-FR', {
        day: '2-digit', month: '2-digit', year: '2-digit',
        hour: '2-digit', minute: '2-digit'
      });
    } catch { return d; }
  }

  formatDateFull(d: string): string {
    if (!d) return '—';
    try {
      return new Date(d).toLocaleString('fr-FR', {
        day: '2-digit', month: '2-digit', year: 'numeric',
        hour: '2-digit', minute: '2-digit'
      });
    } catch { return d; }
  }
}
