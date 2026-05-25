import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RegularisationService } from '../../core/services/regularisation.service';
import { RegularisationCarteService } from '../../core/services/regularisation-carte.service';
import { RegularisationVirementService } from '../../core/services/regularisation-virement.service';
import { AuthService } from '../../core/services/auth.service';
import {
  InvoiceDataResponse,
  BulkRegularisationResponse,
  RegularisationCarteResponse,
  RegularisationVirementRequest,
  RegularisationVirementResponse
} from '../../core/models/models';
import { BulkWalletSseComponent } from './BulkWalletSseComponent';

type Step        = 'form' | 'preview' | 'result';
type Mode        = 'single' | 'bulk';
type PaymentType = 'WALLET' | 'CARTE' | 'VIREMENT';

@Component({
  selector: 'app-regularisation',
  standalone: true,
  imports: [CommonModule, FormsModule, BulkWalletSseComponent],
  template: `
  <div class="p-8 animate-fade-in">
    <div class="mb-8">
      <p class="page-label">Opérations</p>
      <h1 class="page-title">Régularisation</h1>
      <p class="text-sm mt-1" style="color:var(--text-muted);">Régulariser un paiement unitaire ou en masse</p>
    </div>

    <!-- ═══ Type de paiement ═══ -->
    <div class="flex gap-1 mb-4 p-1 rounded-xl w-fit" style="background: var(--surface-200); border: 1px solid var(--card-border);">
      <button (click)="setPaymentType('CARTE')" class="px-5 py-2 rounded-lg text-sm font-semibold transition-all duration-200 flex items-center gap-2"
              [style]="paymentType() === 'CARTE' ? 'background: var(--brand-teal); color: #fff; box-shadow: 0 2px 8px rgba(26,143,160,0.35);' : 'color: var(--text-secondary);'">
        <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z"/>
        </svg>
        Carte
      </button>
      <button (click)="setPaymentType('WALLET')" class="px-5 py-2 rounded-lg text-sm font-semibold transition-all duration-200 flex items-center gap-2"
              [style]="paymentType() === 'WALLET' ? 'background: var(--brand-navy); color: #fff; box-shadow: 0 2px 8px rgba(30,45,61,0.25);' : 'color: var(--text-secondary);'">
        <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2z"/>
        </svg>
        Wallet
      </button>
      @if (isAdmin()) {
        <button (click)="setPaymentType('VIREMENT')" class="px-5 py-2 rounded-lg text-sm font-semibold transition-all duration-200 flex items-center gap-2"
                [style]="paymentType() === 'VIREMENT' ? 'background: #6366f1; color: #fff; box-shadow: 0 2px 8px rgba(99,102,241,0.35);' : 'color: var(--text-secondary);'">
          <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4"/>
          </svg>
          Virement
        </button>
      }
    </div>

    <!-- ═══ Mode Unitaire / En masse (WALLET seulement) ═══ -->
    @if (paymentType() === 'WALLET') {
      <div class="flex gap-1 mb-4 p-1 rounded-xl w-fit" style="background: var(--surface-200); border: 1px solid var(--card-border);">
        <button (click)="setMode('single')" class="px-5 py-2 rounded-lg text-sm font-semibold transition-all duration-200 flex items-center gap-2"
                [style]="mode() === 'single' ? 'background: var(--brand-navy); color: #fff;' : 'color: var(--text-secondary);'">
          <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"/>
          </svg>
          Unitaire
        </button>
        <button (click)="setMode('bulk')" class="px-5 py-2 rounded-lg text-sm font-semibold transition-all duration-200 flex items-center gap-2"
                [style]="mode() === 'bulk' ? 'background: var(--brand-navy); color: #fff;' : 'color: var(--text-secondary);'">
          <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12"/>
          </svg>
          En masse (Excel)
        </button>
      </div>
    }

    <!-- ═══════════════════ SINGLE CARTE ═══════════════════ -->
    @if (paymentType() === 'CARTE' && mode() === 'single') {
      <div class="max-w-2xl mx-auto">
        <div class="mb-4 px-3 py-1.5 rounded-lg w-fit flex items-center gap-2 text-xs font-semibold" style="background:rgba(26,143,160,0.1);color:var(--brand-teal);border:1px solid rgba(26,143,160,0.2);">
          <svg class="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z"/>
          </svg>
          Via ClicToPay · express_payments
        </div>
        <div class="flex items-center gap-2 mb-8">
          @for (s of steps; track s.key; let i = $index) {
            <div class="flex items-center gap-2">
              <div class="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 transition-all"
                   [style]="carteStepIndex() > i ? 'background:var(--brand-teal);color:#fff;' : carteStepIndex() === i ? 'background:var(--brand-navy);color:#fff;box-shadow:0 2px 8px rgba(30,45,61,0.25);' : 'background:var(--surface-200);color:var(--text-muted);border:1.5px solid var(--card-border);'">
                @if (carteStepIndex() > i) {
                  <svg class="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="3" d="M5 13l4 4L19 7"/></svg>
                } @else { {{ i + 1 }} }
              </div>
              <span class="text-xs font-semibold hidden sm:block" [class]="carteStepIndex() >= i ? 'text-slate-700' : 'text-slate-400'">{{ s.label }}</span>
            </div>
            @if (i < steps.length - 1) {
              <div class="flex-1 h-px mx-1" [class]="carteStepIndex() > i ? 'bg-teal-400/50' : 'bg-slate-200'"></div>
            }
          }
        </div>
        @if (carteStep() === 'form') {
          <div class="card animate-slide-up">
            <h2 class="text-base font-bold mb-6" style="color:var(--text-primary);font-family:'Outfit',sans-serif;">Saisir la référence</h2>
            <div class="space-y-5">
              <div>
                <label class="block text-xs font-semibold uppercase tracking-wider mb-1.5" style="color: var(--text-secondary);">Référence <span style="color: #dc2626;">*</span></label>
                <input type="text" [(ngModel)]="reference" (keyup.enter)="carteFetch()" class="input-field font-mono text-lg tracking-wider" placeholder="ex: 207901300"/>
              </div>
              <div>
                <label class="block text-xs font-semibold uppercase tracking-wider mb-1.5" style="color: var(--text-secondary);">Montant <span style="color: #dc2626;">*</span></label>
                <input type="text" [(ngModel)]="amount" (keyup.enter)="carteFetch()" class="input-field font-mono" placeholder="ex: 157000"/>
              </div>
              <div>
                <label class="block text-xs font-semibold uppercase tracking-wider mb-1.5" style="color: var(--text-secondary);">
                  N° Ticket Helpdesk
                  <span class="ml-1 text-xs font-normal normal-case tracking-normal" style="color:var(--text-muted);">(optionnel)</span>
                </label>
                <input type="text" [(ngModel)]="ticketNumber" class="input-field font-mono text-sm" placeholder="ex: 12345"/>
              </div>
              @if (carteFetchError()) {
                <div class="px-4 py-3 rounded-xl bg-danger-500/10 border border-danger-500/20 text-danger-400 text-sm flex items-start gap-2">
                  <svg class="w-4 h-4 mt-0.5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
                  {{ carteFetchError() }}
                </div>
              }
              <button (click)="carteFetch()" [disabled]="!isFormValid() || carteFetchLoading()" class="btn-primary w-full justify-center py-3" [style.opacity]="!isFormValid() ? '0.5' : '1'" [style.cursor]="!isFormValid() ? 'not-allowed' : 'pointer'">
                @if (carteFetchLoading()) {
                  <svg class="w-5 h-5 animate-spin" fill="none" viewBox="0 0 24 24"><circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"/><path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/></svg>
                  Interrogation ClicToPay...
                } @else {
                  <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/></svg>
                  Vérifier via ClicToPay
                }
              </button>
            </div>
          </div>
        }
        @if (carteStep() === 'preview' && cartePreview()) {
          <div class="space-y-4 animate-slide-up">
            <div class="px-5 py-4 rounded-2xl flex items-center gap-4 border"
                [style]="carteIsReady() ? 'background:rgba(16,185,129,0.06);border-color:rgba(16,185,129,0.2);' : 'background:rgba(245,158,11,0.06);border-color:rgba(245,158,11,0.2);'">
             @if (carteIsReady()) {
                <div class="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0" style="background:rgba(16,185,129,0.12);">
                  <svg class="w-5 h-5" style="color:#059669;" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
                </div>
                <div>
              <p class="font-semibold text-sm" style="color:#059669;">Transaction trouvée · Prêt pour régularisation</p>
<p class="text-xs mt-0.5" style="color:var(--text-muted);">État ClicToPay : {{ cartePreview()!.status }}</p>
                </div>
              } @else {
                <div class="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0" style="background:rgba(245,158,11,0.12);">
                  <svg class="w-5 h-5" style="color:#d97706;" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
                </div>
                <div>
                  <p class="font-semibold text-sm" style="color:#d97706;">Attention</p>
                  <p class="text-xs mt-0.5" style="color:var(--text-muted);">{{ cartePreview()!.details }}</p>
                </div>
              }
            </div>
            <div class="card">
              <h3 class="text-sm font-bold mb-4" style="color:var(--text-primary);font-family:'Outfit',sans-serif;">Détails de la transaction</h3>
              <div class="grid grid-cols-2 gap-3">
                <div class="px-4 py-3 rounded-xl" style="background:var(--surface-100);">
                  <p class="text-[10px] font-semibold uppercase tracking-wider mb-1" style="color:var(--text-muted);">Facturier</p>
                  <p class="text-sm font-semibold" style="color:var(--text-primary);">{{ cartePreview()!.facturierName || '—' }}</p>
                </div>
                <div class="px-4 py-3 rounded-xl" style="background:var(--surface-100);">
                  <p class="text-[10px] font-semibold uppercase tracking-wider mb-1" style="color:var(--text-muted);">Montant déposé</p>
                  <p class="text-sm font-semibold font-mono" style="color:var(--text-primary);">{{ cartePreview()!.depositedAmount | number }} millimes</p>
                </div>
                <div class="px-4 py-3 rounded-xl" style="background:var(--surface-100);">
                  <p class="text-[10px] font-semibold uppercase tracking-wider mb-1" style="color:var(--text-muted);">PAN (masqué)</p>
                  <p class="text-sm font-mono font-semibold" style="color:var(--text-primary);">{{ cartePreview()!.pan || '—' }}</p>
                </div>
                <div class="px-4 py-3 rounded-xl" style="background:var(--surface-100);">
                  <p class="text-[10px] font-semibold uppercase tracking-wider mb-1" style="color:var(--text-muted);">Code approbation</p>
                  <p class="text-sm font-mono font-semibold" style="color:var(--text-primary);">{{ cartePreview()!.approvalCode || '—' }}</p>
                </div>
                <div class="px-4 py-3 rounded-xl col-span-2" style="background:var(--surface-100);">
                  <p class="text-[10px] font-semibold uppercase tracking-wider mb-1" style="color:var(--text-muted);">État paiement ClicToPay</p>
                  <p class="text-sm font-semibold" style="color:var(--text-primary);">{{ cartePreview()!.status || '—' }}</p>
                </div>
              </div>
            </div>
            @if (carteProcessError()) {
              <div class="px-4 py-3 rounded-xl text-sm flex items-start gap-2" style="background:rgba(239,68,68,0.07);border:1px solid rgba(239,68,68,0.15);color:#dc2626;">{{ carteProcessError() }}</div>
            }
            <div class="flex gap-3">
              <button (click)="carteReset()" class="btn-secondary flex-1 justify-center">Annuler</button>
              <button (click)="carteProcess()" [disabled]="carteProcessLoading() || !carteIsReady()" class="btn-primary flex-1 justify-center" style="background:linear-gradient(135deg,var(--brand-teal-dark),var(--brand-teal));">
                @if (carteProcessLoading()) {
                  <svg class="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24"><circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"/><path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/></svg>
                  Régularisation en cours...
                } @else {
                  <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"/></svg>
                  Confirmer la régularisation Carte
                }
              </button>
            </div>
          </div>
        }
        @if (carteStep() === 'result' && carteResult()) {
          <div class="card text-center animate-slide-up py-10">
            @if (carteResult()!.success) {
              <div class="w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-5" style="background:rgba(16,185,129,0.08);">
                <svg class="w-10 h-10" style="color:#059669;" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
              </div>
              <h2 class="text-2xl font-bold mb-2" style="color:var(--text-primary);font-family:'Outfit',sans-serif;">Régularisation Carte réussie !</h2>
              <p class="mb-1" style="color:var(--text-muted);">Référence <span class="font-mono" style="color:var(--text-primary);">{{ reference }}</span></p>
              <div class="flex gap-3 justify-center mt-4 mb-6 flex-wrap">
                @if (carteResult()!.pan) {
                  <span class="px-3 py-1.5 rounded-lg text-xs font-mono" style="background:rgba(26,143,160,0.1);color:var(--brand-teal);">PAN: {{ carteResult()!.pan }}</span>
                }
                @if (carteResult()!.approvalCode) {
                  <span class="px-3 py-1.5 rounded-lg text-xs font-mono" style="background:rgba(16,185,129,0.1);color:#059669;">Code: {{ carteResult()!.approvalCode }}</span>
                }
              </div>
              <p class="text-sm mb-8" style="color:#059669;">{{ carteResult()!.details }}</p>
            } @else {
              <div class="w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-5" style="background:rgba(239,68,68,0.08);">
                <svg class="w-10 h-10" style="color:#dc2626;" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/></svg>
              </div>
              <h2 class="text-2xl font-bold mb-2" style="color:var(--text-primary);font-family:'Outfit',sans-serif;">Régularisation Carte échouée</h2>
              <p class="text-sm mb-8" style="color:#dc2626;">{{ carteResult()!.details }}</p>
            }
            <button (click)="carteReset()" class="btn-primary mx-auto" style="background:linear-gradient(135deg,var(--brand-teal-dark),var(--brand-teal));">
              <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4"/></svg>
              Nouvelle régularisation Carte
            </button>
          </div>
        }
      </div>
    }

    <!-- ═══════════════════ SINGLE WALLET ═══════════════════ -->
    @if (mode() === 'single' && paymentType() === 'WALLET') {
      <div class="max-w-2xl mx-auto">
        <div class="flex items-center gap-2 mb-8">
          @for (s of steps; track s.key; let i = $index) {
            <div class="flex items-center gap-2">
              <div class="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 transition-all"
                   [style]="stepIndex() > i ? 'background:var(--brand-teal);color:#fff;' : stepIndex() === i ? 'background:var(--brand-navy);color:#fff;box-shadow:0 2px 8px rgba(30,45,61,0.25);' : 'background:var(--surface-200);color:var(--text-muted);border:1.5px solid var(--card-border);'">
                @if (stepIndex() > i) {
                  <svg class="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="3" d="M5 13l4 4L19 7"/></svg>
                } @else { {{ i + 1 }} }
              </div>
              <span class="text-xs font-semibold hidden sm:block" [class]="stepIndex() >= i ? 'text-slate-700' : 'text-slate-400'">{{ s.label }}</span>
            </div>
            @if (i < steps.length - 1) {
              <div class="flex-1 h-px mx-1" [class]="stepIndex() > i ? 'bg-teal-400/50' : 'bg-slate-200'"></div>
            }
          }
        </div>
        @if (step() === 'form') {
          <div class="card animate-slide-up">
            <h2 class="text-base font-bold mb-6" style="color:var(--text-primary);font-family:'Outfit',sans-serif;">Saisir la référence</h2>
            <div class="space-y-5">
              <div>
                <label class="block text-xs font-semibold uppercase tracking-wider mb-1.5" style="color: var(--text-secondary);">Référence <span style="color: #dc2626;">*</span></label>
                <input type="text" [(ngModel)]="reference" (keyup.enter)="fetchData()" class="input-field font-mono text-lg tracking-wider" placeholder="ex: 207901300"/>
              </div>
              <div>
                <label class="block text-xs font-semibold uppercase tracking-wider mb-1.5" style="color: var(--text-secondary);">Montant <span style="color: #dc2626;">*</span></label>
                <input type="text" [(ngModel)]="amount" (keyup.enter)="fetchData()" class="input-field font-mono" placeholder="ex: 157000"/>
              </div>
              <div>
                <label class="block text-xs font-semibold uppercase tracking-wider mb-1.5" style="color: var(--text-secondary);">
                  N° Ticket Helpdesk
                  <span class="ml-1 text-xs font-normal normal-case tracking-normal" style="color:var(--text-muted);">(optionnel)</span>
                </label>
                <input type="text" [(ngModel)]="ticketNumber" class="input-field font-mono text-sm" placeholder="ex: 12345"/>
              </div>
              @if (fetchError()) {
                <div class="px-4 py-3 rounded-xl bg-danger-500/10 border border-danger-500/20 text-danger-400 text-sm">{{ fetchError() }}</div>
              }
              <button (click)="fetchData()" [disabled]="!isFormValid() || fetchLoading()" class="btn-primary w-full justify-center py-3" [style.opacity]="!isFormValid() ? '0.5' : '1'" [style.cursor]="!isFormValid() ? 'not-allowed' : 'pointer'">
                @if (fetchLoading()) {
                  <svg class="w-5 h-5 animate-spin" fill="none" viewBox="0 0 24 24"><circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"/><path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/></svg>
                  Recherche...
                } @else {
                  <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/></svg>
                  Rechercher et vérifier
                }
              </button>
            </div>
          </div>
        }
        @if (step() === 'preview' && invoiceData()) {
          <div class="space-y-4 animate-slide-up">
            <div class="px-5 py-4 rounded-2xl flex items-center gap-4 border"
                 [style]="invoiceData()!.readyToRegularise ? 'background:rgba(16,185,129,0.06);border-color:rgba(16,185,129,0.2);' : 'background:rgba(245,158,11,0.06);border-color:rgba(245,158,11,0.2);'">
              @if (invoiceData()!.readyToRegularise) {
                <div class="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0" style="background:rgba(16,185,129,0.12);">
                  <svg class="w-5 h-5" style="color:#059669;" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
                </div>
                <div>
                  <p class="font-semibold text-sm" style="color:#059669;">Prêt pour la régularisation</p>
                  <p class="text-xs mt-0.5" style="color:var(--text-muted);">Vérifiez les informations avant de confirmer</p>
                </div>
              } @else {
                <div class="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0" style="background:rgba(245,158,11,0.12);">
                  <svg class="w-5 h-5" style="color:#d97706;" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
                </div>
                <div>
                  <p class="font-semibold text-sm" style="color:#d97706;">Non prêt : {{ invoiceData()!.notReadyReason }}</p>
                </div>
              }
            </div>
            <div class="card divide-y" style="divide-color: var(--surface-100);">
              @for (row of dataRows(); track row.label) {
                <div class="flex items-center justify-between py-3 px-1 first:pt-0 last:pb-0" [class]="row.highlight ? 'text-amber-600' : ''">
                  <span class="text-xs font-medium" style="color:var(--text-muted);">{{ row.label }}</span>
                  <span class="text-sm font-semibold" [style]="row.highlight ? 'color:#d97706;' : 'color:var(--text-primary);'">{{ row.value }}</span>
                </div>
              }
            </div>
            @if (processError()) {
              <div class="px-4 py-3 rounded-xl text-sm" style="background:rgba(239,68,68,0.07);border:1px solid rgba(239,68,68,0.15);color:#dc2626;">{{ processError() }}</div>
            }
            <div class="flex gap-3">
              <button (click)="reset()" class="btn-secondary flex-1 justify-center">Annuler</button>
              <button (click)="process()" [disabled]="processLoading()" class="btn-primary flex-1 justify-center">
                @if (processLoading()) {
                  <svg class="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24"><circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"/><path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/></svg>
                  Traitement...
                } @else {
                  <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"/></svg>
                  Confirmer la régularisation
                }
              </button>
            </div>
          </div>
        }
        @if (step() === 'result' && result()) {
          <div class="card text-center animate-slide-up py-10">
            @if (result()!.success) {
              <div class="w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-5" style="background:rgba(16,185,129,0.08);">
                <svg class="w-10 h-10" style="color:#059669;" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
              </div>
              <h2 class="text-2xl font-bold mb-2" style="color:var(--text-primary);font-family:'Outfit',sans-serif;">Régularisation réussie !</h2>
              <p class="mb-1" style="color:var(--text-muted);">Référence <span class="font-mono" style="color:var(--text-primary);">{{ reference }}</span></p>
              <p class="text-sm mb-8" style="color:#059669;">{{ result()!.details }}</p>
            } @else {
              <div class="w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-5" style="background:rgba(239,68,68,0.08);">
                <svg class="w-10 h-10" style="color:#dc2626;" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/></svg>
              </div>
              <h2 class="text-2xl font-bold mb-2" style="color:var(--text-primary);font-family:'Outfit',sans-serif;">Régularisation échouée</h2>
              <p class="text-sm mb-8" style="color:#dc2626;">{{ result()!.details }}</p>
            }
            <button (click)="reset()" class="btn-primary mx-auto">
              <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4"/></svg>
              Nouvelle régularisation
            </button>
          </div>
        }
      </div>
    }

    <!-- ═══════════════════ VIREMENT ═══════════════════ -->
    @if (paymentType() === 'VIREMENT') {
      <div class="max-w-2xl mx-auto">
        <div class="flex items-center gap-2 mb-8">
          @for (s of steps; track s.key; let i = $index) {
            <div class="flex items-center gap-2">
              <div class="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 transition-all"
                   [style]="virStepIndex() > i ? 'background:#6366f1;color:#fff;' : virStepIndex() === i ? 'background:#4f46e5;color:#fff;' : 'background:var(--surface-200);color:var(--text-muted);border:1.5px solid var(--card-border);'">
                @if (virStepIndex() > i) {
                  <svg class="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="3" d="M5 13l4 4L19 7"/></svg>
                } @else { {{ i + 1 }} }
              </div>
              <span class="text-xs font-semibold hidden sm:block" [class]="virStepIndex() >= i ? 'text-slate-700' : 'text-slate-400'">{{ s.label }}</span>
            </div>
            @if (i < steps.length - 1) {
              <div class="flex-1 h-px mx-1" [style]="virStepIndex() > i ? 'background:#a5b4fc;' : 'background:#e2e8f0;'"></div>
            }
          }
        </div>
        @if (virStep() === 'form') {
          <div class="card animate-slide-up">
            <h2 class="text-base font-bold mb-6" style="color:var(--text-primary);font-family:'Outfit',sans-serif;">Informations de virement</h2>
            <div class="space-y-5">
              <div><label class="block text-xs font-semibold uppercase tracking-wider mb-1.5" style="color: var(--text-secondary);">Référence <span style="color: #dc2626;">*</span></label>
                <input type="text" [(ngModel)]="reference" class="input-field font-mono text-lg" placeholder="ex: 207901300"/></div>
              <div><label class="block text-xs font-semibold uppercase tracking-wider mb-1.5" style="color: var(--text-secondary);">Montant <span style="color: #dc2626;">*</span></label>
                <input type="text" [(ngModel)]="amount" class="input-field font-mono" placeholder="ex: 157000"/></div>
              <div><label class="block text-xs font-semibold uppercase tracking-wider mb-1.5" style="color: var(--text-secondary);">Compte <span style="color: #dc2626;">*</span></label>
                <input type="text" [(ngModel)]="virCompte" class="input-field font-mono" placeholder="ex: 10000123456"/></div>
              <div><label class="block text-xs font-semibold uppercase tracking-wider mb-1.5" style="color: var(--text-secondary);">Code autorisation <span style="color: #dc2626;">*</span></label>
                <input type="text" [(ngModel)]="virCodeAutorisation" class="input-field font-mono" placeholder="ex: AUTH123456"/></div>
              @if (virFetchError()) {
                <div class="px-4 py-3 rounded-xl text-sm" style="background:rgba(239,68,68,0.07);border:1px solid rgba(239,68,68,0.15);color:#dc2626;">{{ virFetchError() }}</div>
              }
              <button (click)="virFetchData()" [disabled]="!isVirFormValid() || virFetchLoading()" class="btn-primary w-full justify-center py-3" [style.opacity]="!isVirFormValid() ? '0.5' : '1'" style="background:linear-gradient(135deg,#4f46e5,#6366f1);">
                @if (virFetchLoading()) { <svg class="w-5 h-5 animate-spin" fill="none" viewBox="0 0 24 24"><circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"/><path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/></svg> Vérification... }
                @else { <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/></svg> Vérifier }
              </button>
            </div>
          </div>
        }
        @if (virStep() === 'preview' && virInvoiceData()) {
          <div class="space-y-4 animate-slide-up">
            <div class="card divide-y" style="divide-color: var(--surface-100);">
              @for (row of virDataRows(); track row.label) {
                <div class="flex items-center justify-between py-3 px-1 first:pt-0 last:pb-0">
                  <span class="text-xs font-medium" style="color:var(--text-muted);">{{ row.label }}</span>
                  <span class="text-sm font-semibold" [style]="row.highlight ? 'color:#d97706;' : 'color:var(--text-primary);'">{{ row.value }}</span>
                </div>
              }
            </div>
            @if (virProcessError()) {
              <div class="px-4 py-3 rounded-xl text-sm" style="background:rgba(239,68,68,0.07);border:1px solid rgba(239,68,68,0.15);color:#dc2626;">{{ virProcessError() }}</div>
            }
            <div class="flex gap-3">
              <button (click)="virReset()" class="btn-secondary flex-1 justify-center">Annuler</button>
              <button (click)="virProcess()" [disabled]="virProcessLoading()" class="btn-primary flex-1 justify-center" style="background:linear-gradient(135deg,#4f46e5,#6366f1);">
                @if (virProcessLoading()) { <svg class="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24"><circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"/><path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/></svg> Traitement... }
                @else { <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"/></svg> Confirmer le virement }
              </button>
            </div>
          </div>
        }
        @if (virStep() === 'result' && virResult()) {
          <div class="card text-center animate-slide-up py-10">
            @if (virResult()!.success) {
              <div class="w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-5" style="background:rgba(99,102,241,0.08);">
                <svg class="w-10 h-10" style="color:#6366f1;" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
              </div>
              <h2 class="text-2xl font-bold mb-2" style="color:var(--text-primary);font-family:'Outfit',sans-serif;">Virement réussi !</h2>
              <p class="mb-1" style="color:var(--text-muted);">Référence <span class="font-mono" style="color:var(--text-primary);">{{ reference }}</span></p>
              <p class="text-sm mb-8" style="color:#059669;">{{ virResult()?.details }}</p>
            } @else {
              <div class="w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-5" style="background:rgba(239,68,68,0.08);">
                <svg class="w-10 h-10" style="color:#dc2626;" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/></svg>
              </div>
              <h2 class="text-2xl font-bold mb-2" style="color:var(--text-primary);font-family:'Outfit',sans-serif;">Virement échoué</h2>
              <p class="text-sm mb-8" style="color:#dc2626;">{{ virResult()?.details }}</p>
            }
            <button (click)="virReset()" class="btn-primary mx-auto" style="background: linear-gradient(135deg, #4f46e5, #6366f1);">
              <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4"/></svg>
              Nouveau virement
            </button>
          </div>
        }
      </div>
    }

    <!-- ═══════════════════ BULK MODE WALLET ═══════════════════ -->
    @if (mode() === 'bulk' && paymentType() === 'WALLET') {
      <app-bulk-wallet-sse></app-bulk-wallet-sse>
    }

  </div>
  `
})
export class RegularisationComponent {

  mode        = signal<Mode>('single');
  paymentType = signal<PaymentType>('WALLET');

  reference    = '';
  amount       = '';
  ticketNumber = '';

  steps = [
    { key: 'form',    label: 'Référence'    },
    { key: 'preview', label: 'Vérification' },
    { key: 'result',  label: 'Résultat'     }
  ];

  // ── Wallet ────────────────────────────────────────────────────────────────
  step           = signal<Step>('form');
  stepIndex      = () => ['form', 'preview', 'result'].indexOf(this.step());
  invoiceData    = signal<InvoiceDataResponse | null>(null);
  result         = signal<any>(null);
  fetchLoading   = signal(false);
  fetchError     = signal('');
  processLoading = signal(false);
  processError   = signal('');

  // ── Carte ─────────────────────────────────────────────────────────────────
  carteStep           = signal<Step>('form');
  carteStepIndex      = () => ['form', 'preview', 'result'].indexOf(this.carteStep());
  cartePreview        = signal<RegularisationCarteResponse | null>(null);
  carteResult         = signal<RegularisationCarteResponse | null>(null);
  carteFetchLoading   = signal(false);
  carteFetchError     = signal('');
  carteProcessLoading = signal(false);
  carteProcessError   = signal('');

  // ── Virement ──────────────────────────────────────────────────────────────
  virStep             = signal<Step>('form');
  virStepIndex        = () => ['form', 'preview', 'result'].indexOf(this.virStep());
  virInvoiceData      = signal<InvoiceDataResponse | null>(null);
  virResult           = signal<any>(null);
  virFetchLoading     = signal(false);
  virFetchError       = signal('');
  virProcessLoading   = signal(false);
  virProcessError     = signal('');
  virCompte           = '';
  virCodeAutorisation = '';

  // ── Bulk (legacy — gardé pour compatibilité, l'UI utilise BulkWalletSseComponent) ──
  bulkFile    = signal<File | null>(null);
  bulkLoading = signal(false);
  bulkError   = signal('');
  bulkResult  = signal<BulkRegularisationResponse | null>(null);
  dragOver    = signal(false);

  isAdmin = () => this.auth.isAdmin();

  constructor(
    private svc:       RegularisationService,
    private carteSvc:  RegularisationCarteService,
    private virementSvc: RegularisationVirementService,
    private auth:      AuthService
  ) {}

  isFormValid():    boolean { return !!(this.reference?.trim()) && !!(this.amount?.trim()); }
  isVirFormValid(): boolean {
    return !!(this.reference?.trim()) && !!(this.amount?.trim())
        && !!(this.virCompte?.trim()) && !!(this.virCodeAutorisation?.trim());
  }

  setMode(m: Mode) { this.mode.set(m); this.reset(); this.virReset(); this.resetBulk(); }

  setPaymentType(t: PaymentType) {
    if (t === 'VIREMENT' && !this.isAdmin()) return;
    this.paymentType.set(t);
    if (t !== 'WALLET') this.mode.set('single');
    this.reset(); this.virReset(); this.carteReset();
  }

  // ── Wallet ────────────────────────────────────────────────────────────────
  dataRows = () => {
    const d = this.invoiceData();
    if (!d) return [];
    return [
      { label: 'Référence',          value: d.reference,          highlight: false },
      { label: 'Montant original',   value: d.originalAmount,     highlight: false },
      { label: 'Service',            value: d.service,            highlight: false },
      { label: 'Facturier',          value: d.facturierName,      highlight: false },
      { label: 'FSP Solution',       value: d.fspSolutionLabel,   highlight: false },
      { label: 'FSP Name',           value: d.fspName,            highlight: false },
      { label: 'Statut paiement',    value: d.paymentStatus,      highlight: false },
      { label: 'Moyen de paiement',  value: d.paymentMean,        highlight: false },
      { label: 'Compte source',      value: d.sourceAccount,      highlight: false },
      { label: 'Compte destination', value: d.destinationAccount, highlight: false },
      { label: 'Code transaction',   value: d.transactionCode,    highlight: false },
      { label: 'Canal',              value: d.canalLabel,         highlight: false },
      ...(d.ttcAmount       ? [{ label: 'Montant TTC', value: d.ttcAmount,                              highlight: false }] : []),
      ...(d.duplicateCount > 1 ? [{ label: 'Doublons', value: `⚠ ${d.duplicateCount} doublons détectés`, highlight: true  }] : []),
    ].filter(r => r.value);
  };

  fetchData() {
    if (!this.isFormValid()) return;
    this.fetchLoading.set(true); this.fetchError.set('');
    this.svc.fetchData(this.reference, this.amount || undefined).subscribe({
      next: data => { this.invoiceData.set(data); this.step.set('preview'); this.fetchLoading.set(false); },
      error: e   => { this.fetchError.set(e?.error?.message ?? 'Erreur lors de la recherche'); this.fetchLoading.set(false); }
    });
  }

  process() {
    this.processLoading.set(true); this.processError.set('');
    this.svc.process({ reference: this.reference, amount: +this.amount, type: 'WALLET', ticketNumber: this.ticketNumber || undefined }).subscribe({
      next: res => { this.result.set(res); this.step.set('result'); this.processLoading.set(false); },
      error: e  => { this.processError.set(e?.error?.message ?? 'Erreur lors du traitement'); this.processLoading.set(false); }
    });
  }

  reset() {
    this.reference = ''; this.amount = ''; this.ticketNumber = '';
    this.step.set('form'); this.invoiceData.set(null); this.result.set(null);
    this.fetchError.set(''); this.processError.set('');
  }

  // ── Carte ─────────────────────────────────────────────────────────────────
  carteFetch() {
    if (!this.isFormValid()) return;
    this.carteFetchLoading.set(true); this.carteFetchError.set('');
    this.carteSvc.fetchData(this.reference, this.amount || undefined).subscribe({
      next: data => { this.cartePreview.set(data); this.carteStep.set('preview'); this.carteFetchLoading.set(false); },
      error: e   => { this.carteFetchError.set(e?.error?.message ?? 'Erreur ClicToPay'); this.carteFetchLoading.set(false); }
    });
  }

  carteProcess() {
    this.carteProcessLoading.set(true); this.carteProcessError.set('');
    this.carteSvc.process({ reference: this.reference, amount: this.amount, ticketNumber: this.ticketNumber || undefined }).subscribe({
      next: res => { this.carteResult.set(res); this.carteStep.set('result'); this.carteProcessLoading.set(false); },
      error: e  => { this.carteProcessError.set(e?.error?.message ?? 'Erreur lors du traitement Carte'); this.carteProcessLoading.set(false); }
    });
  }

  carteReset() {
    this.reference = ''; this.amount = ''; this.ticketNumber = '';
    this.carteStep.set('form'); this.cartePreview.set(null); this.carteResult.set(null);
    this.carteFetchError.set(''); this.carteProcessError.set('');
  }

  // ── Virement ──────────────────────────────────────────────────────────────
  virDataRows = () => {
    const d = this.virInvoiceData();
    if (!d) return [];
    return [
      { label: 'Référence',          value: d.reference,          highlight: false },
      { label: 'Montant original',   value: d.originalAmount,     highlight: false },
      { label: 'Service',            value: d.service,            highlight: false },
      { label: 'Facturier',          value: d.facturierName,      highlight: false },
      { label: 'Statut paiement',    value: d.paymentStatus,      highlight: false },
      { label: 'Compte source',      value: d.sourceAccount,      highlight: false },
      { label: 'Compte destination', value: d.destinationAccount, highlight: false },
      ...(d.duplicateCount > 1 ? [{ label: 'Doublons', value: `⚠ ${d.duplicateCount} doublons détectés`, highlight: true }] : []),
    ].filter(r => r.value);
  };

  virFetchData() {
    if (!this.isVirFormValid()) return;
    this.virFetchLoading.set(true); this.virFetchError.set('');
    this.virementSvc.fetchData(this.reference, this.amount || undefined).subscribe({
      next: data => { this.virInvoiceData.set(data); this.virStep.set('preview'); this.virFetchLoading.set(false); },
      error: e   => { this.virFetchError.set(e?.error?.message ?? 'Erreur lors de la recherche'); this.virFetchLoading.set(false); }
    });
  }

  virProcess() {
    this.virProcessLoading.set(true); this.virProcessError.set('');
    const req: RegularisationVirementRequest = {
      reference: this.reference,
      amount: this.amount,
      sourceAccount: this.virCompte,
      authorizationCode: this.virCodeAutorisation
    };
    this.virementSvc.process(req).subscribe({
      next: res => { this.virResult.set(res); this.virStep.set('result'); this.virProcessLoading.set(false); },
      error: e  => { this.virProcessError.set(e?.error?.message ?? 'Erreur lors du traitement virement'); this.virProcessLoading.set(false); }
    });
  }

  virReset() {
    this.reference = ''; this.amount = '';
    this.virCompte = ''; this.virCodeAutorisation = '';
    this.virStep.set('form'); this.virInvoiceData.set(null); this.virResult.set(null);
    this.virFetchError.set(''); this.virProcessError.set('');
  }

  // ── Bulk (legacy) ─────────────────────────────────────────────────────────
  onFileChange(e: Event) {
    const f = (e.target as HTMLInputElement).files?.[0];
    if (f) this.bulkFile.set(f);
  }

  onDrop(e: DragEvent) {
    e.preventDefault(); this.dragOver.set(false);
    const f = e.dataTransfer?.files?.[0];
    if (f && (f.name.endsWith('.xlsx') || f.name.endsWith('.xls'))) this.bulkFile.set(f);
    else this.bulkError.set('Format invalide. Utilisez un fichier .xlsx ou .xls');
  }

  processBulk() {
    const f = this.bulkFile();
    if (!f) return;
    this.bulkLoading.set(true); this.bulkError.set('');
    this.svc.processBulk(f).subscribe({
      next: r => { this.bulkResult.set(r); this.bulkLoading.set(false); },
      error: e => { this.bulkError.set(e?.error?.message ?? 'Erreur lors du traitement'); this.bulkLoading.set(false); }
    });
  }

  resetBulk() {
    this.bulkFile.set(null); this.bulkResult.set(null);
    this.bulkError.set(''); this.dragOver.set(false);
  }
  carteIsReady(): boolean {
  const p = this.cartePreview();
  return !!p && p.success && p.status !== 'ALREADY_PAID';
}

  formatFileSize(bytes: number): string {
    if (bytes < 1024)        return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  }

  // ── Export Excel ──────────────────────────────────────────────────────────
  // Colonnes : RÉFÉRENCE · MONTANT · FACTURIER · FSP SOLUTION · STATUT
  // ⚠ Aucune donnée technique (details / errorMessage / IDs internes) exposée.
  // npm install xlsx-js-style
  exportBulkExcel(): void {
    const r = this.bulkResult();
    if (!r?.results?.length) return;

    import('xlsx-js-style').then((XLSX: any) => {

      // ── Palette ────────────────────────────────────────────────────────
      const C = {
        teal:      '1A8FA0',
        tealLight: 'E0F7FA',
        tealBold:  '2EB8CC',
        navy:      '1E2D3D',
        white:     'FFFFFF',
        greenBg:   'DCFCE7',
        greenFg:   '15803D',
        redBg:     'FEE2E2',
        redFg:     'B91C1C',
        greyAlt:   'F8FAFC',
        blueBg:    'EFF6FF',
        slateText: '475569',
        mutedText: '94A3B8',
        summaryBg: 'EFF6FF',
        border:    'E2E8F0',
      };

      // ── Helpers ────────────────────────────────────────────────────────
      const thinBorder = (color = C.border) => ({
        top:    { style: 'thin', color: { rgb: color } },
        bottom: { style: 'thin', color: { rgb: color } },
        left:   { style: 'thin', color: { rgb: color } },
        right:  { style: 'thin', color: { rgb: color } },
      });

      const mkHeader = () => ({
        font:      { name: 'Calibri', bold: true, sz: 10, color: { rgb: C.white } },
        fill:      { fgColor: { rgb: C.teal } },
        alignment: { horizontal: 'center', vertical: 'center', wrapText: false },
        border: {
          bottom: { style: 'medium', color: { rgb: C.white } },
          right:  { style: 'thin',   color: { rgb: C.tealBold } },
          top:    { style: 'thin',   color: { rgb: C.teal } },
          left:   { style: 'thin',   color: { rgb: C.teal } },
        },
      });

      const mkData = (fg: string, bg: string, bold = false,
                      fontName = 'Calibri', align = 'left') => ({
        font:      { name: fontName, bold, sz: 10, color: { rgb: fg } },
        fill:      { fgColor: { rgb: bg } },
        alignment: { horizontal: align, vertical: 'center' },
        border:    thinBorder(),
      });

      const mkBadge = (fg: string, bg: string) => ({
        font:      { name: 'Calibri', bold: true, sz: 9, color: { rgb: fg } },
        fill:      { fgColor: { rgb: bg } },
        alignment: { horizontal: 'center', vertical: 'center' },
        border:    thinBorder(bg),
      });

      const mkSummary = (fg = C.navy) => ({
        font:      { name: 'Calibri', bold: true, sz: 10, color: { rgb: fg } },
        fill:      { fgColor: { rgb: C.summaryBg } },
        alignment: { horizontal: 'center', vertical: 'center' },
        border: {
          top:    { style: 'medium', color: { rgb: C.teal } },
          bottom: { style: 'thin',   color: { rgb: C.border } },
          left:   { style: 'thin',   color: { rgb: C.border } },
          right:  { style: 'thin',   color: { rgb: C.border } },
        },
      });

      // ── Sheet ──────────────────────────────────────────────────────────
      const ws: any = {};
      const range   = { s: { r: 0, c: 0 }, e: { r: 0, c: 4 } };

      const set = (row: number, col: number, value: any, style: any) => {
        const addr = XLSX.utils.encode_cell({ r: row, c: col });
        ws[addr]   = { v: value, t: 's', s: style };
        if (row > range.e.r) range.e.r = row;
      };

      // En-têtes (ligne 0)
      ['RÉFÉRENCE', 'MONTANT', 'FACTURIER', 'FSP SOLUTION', 'STATUT']
        .forEach((h, c) => set(0, c, h, mkHeader()));

      // Stats pour résumé
      const results  = r.results;
      const total    = r.totalProcessed  ?? results.length;
      const nbOk     = r.totalSuccess    ?? results.filter((x: any) =>  x.success).length;
      const nbKo     = r.totalFailed     ?? (total - nbOk);
      const taux     = total > 0 ? ((nbOk / total) * 100).toFixed(1) : '0.0';

      // Lignes de données (ligne 1…n)
      results.forEach((item: any, i: number) => {
        const row  = i + 1;
        const isOk = !!item.success;
        const bg   = i % 2 === 0 ? C.white : C.greyAlt;

        // Référence
        set(row, 0, item.reference ?? '',
          mkData(C.navy, bg, false, 'Courier New', 'left'));

        // Montant — formaté avec espace millier
        const raw = String(item.amount ?? '').replace(/\D/g, '');
        const fmt = raw
          ? parseInt(raw, 10).toLocaleString('fr-FR').replace(/\u202f|\s/g, ' ')
          : (item.amount ?? '');
        set(row, 1, fmt,
          mkData(C.navy, bg, false, 'Courier New', 'center'));

        // Facturier — badge teal clair
        const fac = item.facturierName ?? '';
        set(row, 2, fac || '—',
          fac
            ? { ...mkBadge(C.teal, C.tealLight),
                font: { name: 'Calibri', bold: true, sz: 9, color: { rgb: C.teal } } }
            : mkData(C.mutedText, bg, false, 'Calibri', 'center'));

        // FSP Solution — badge bleu pâle
        const fsp = item.fspSolutionLabel ?? '';
        set(row, 3, fsp || '—',
          fsp
            ? { ...mkBadge(C.slateText, C.blueBg),
                font: { name: 'Calibri', bold: true, sz: 9, color: { rgb: C.slateText } } }
            : mkData(C.mutedText, bg, false, 'Calibri', 'center'));

        // Statut — badge vert / rouge
        set(row, 4,
          isOk ? '✓ Succès' : '✗ Échec',
          mkBadge(isOk ? C.greenFg : C.redFg, isOk ? C.greenBg : C.redBg));
      });

      // Ligne vide séparateur
      const sepRow = total + 1;
      for (let c = 0; c < 5; c++) {
        const addr = XLSX.utils.encode_cell({ r: sepRow, c });
        ws[addr]   = { v: '', t: 's', s: { fill: { fgColor: { rgb: C.white } } } };
      }

      // Ligne résumé
      const sumRow = total + 2;
      [
        { v: `${total} lignes traitées`, fg: C.navy    },
        { v: '',                          fg: C.navy    },
        { v: `✓  ${nbOk} succès`,         fg: C.greenFg },
        { v: `✗  ${nbKo} échec(s)`,        fg: C.redFg   },
        { v: `Taux : ${taux} %`,           fg: C.teal    },
      ].forEach(({ v, fg }, c) => set(sumRow, c, v, mkSummary(fg)));

      range.e.r     = sumRow;
      ws['!ref']    = XLSX.utils.encode_range(range);
      ws['!cols']   = [{ wch: 24 }, { wch: 14 }, { wch: 14 }, { wch: 14 }, { wch: 13 }];
      ws['!rows']   = [
        { hpt: 26 },
        ...results.map(() => ({ hpt: 22 })),
        { hpt: 6  },
        { hpt: 26 },
      ];
      ws['!freeze'] = {
        xSplit: 0, ySplit: 1,
        topLeftCell: 'A2', activePane: 'bottomLeft', state: 'frozen'
      };

      // Export
      const wb  = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'Régularisations');
      const today = new Date().toISOString().slice(0, 10);
      XLSX.writeFile(wb, `regularisation_wallet_${today}.xlsx`);

    }).catch(() => {
      // Fallback CSV silencieux si xlsx-js-style absent
      this._exportFallbackCsv();
    });
  }

  /** Fallback CSV — zéro donnée technique exposée */
  private _exportFallbackCsv(): void {
    const r = this.bulkResult();
    if (!r) return;
    const BOM   = '\uFEFF';
    const sep   = ';';
    const head  = ['RÉFÉRENCE', 'MONTANT', 'FACTURIER', 'FSP SOLUTION', 'STATUT'].join(sep);
    const lines = r.results.map(item => [
      `"${item.reference ?? ''}"`,
      `"${item.amount ?? ''}"`,
      `"${(item as any).facturierName   ?? ''}"`,
      `"${(item as any).fspSolutionLabel ?? ''}"`,
      item.success ? 'Succès' : 'Échec',
    ].join(sep));
    const csv  = BOM + [head, ...lines].join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement('a');
    a.href     = url;
    a.download = `regularisation_wallet_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }
}
