// ─────────────────────────────────────────────────────────────────────────────
// BulkWalletSseComponent.ts  —  VERSION CORRIGÉE v2
//
// CORRECTIONS PAR RAPPORT À LA VERSION PRÉCÉDENTE :
//
//  1. [CRITIQUE] Gestion des événements PHASE_START et FETCH_RESULT
//     → Le backend émet 3 phases : LOADING_EXCEL → FETCHING_DATA → REGULARISING
//       chacune précédée d'un PHASE_START, et FETCHING_DATA émet un FETCH_RESULT
//       par ligne. Ces événements étaient ignorés — l'UI ne montrait rien
//       pendant les phases 1 et 2 (qui peuvent durer plusieurs secondes).
//
//  2. [CRITIQUE] Types SSE incomplets
//     → EventType ne contenait pas 'PHASE_START' ni 'FETCH_RESULT'.
//     → BulkProgressEvent ne contenait pas : currentPhase, fetchSuccess,
//       facturierName, fspSolutionLabel.
//     → Ces champs sont pourtant émis par le backend dans ROW_RESULT,
//       FETCH_RESULT et PHASE_START.
//
//  3. [IMPORTANT] Champs facturierName / fspSolutionLabel absents de RowResult
//     → Le backend inclut ces champs dans chaque ROW_RESULT mais le front
//       ne les capturait pas → ils ne s'affichaient pas dans le tableau.
//     → Colonnes ajoutées dans la table de résultats.
//
//  4. [IMPORTANT] Indicateur de phase absent
//     → Aucun retour visuel sur la phase courante (chargement Excel /
//       récupération des données / régularisation). Ajouté un badge de phase.
//     → Pendant FETCHING_DATA, une barre de progression secondaire montre
//       l'avancement du fetch ligne par ligne.
//
//  5. [BUG CSS] result-row--loading utilisait display:flex sur un <td>
//     → Un <td> avec colspan est un bloc, pas un flex container natif.
//       Corrigé en encapsulant le contenu dans un <div>.
//
//  6. [QUALITÉ] Nom de fichier avec espace (BulkWalletSseComponent .ts)
//     → L'import dans regularisation.component.ts doit pointer vers
//       './BulkWalletSseComponent' (sans espace).
//
//  7. [QUALITÉ] exportExcel() appelait exportCsv() de manière trompeuse
//     → Clarifié avec commentaire et option SheetJS désactivable.
// ─────────────────────────────────────────────────────────────────────────────

import {
  Component,
  signal,
  computed,
  OnDestroy,
  inject,
  ElementRef,
  ViewChild,
  AfterViewChecked,
  NgZone
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../core/services/auth.service';
import * as XLSX from 'xlsx-js-style';

// ── Types SSE ─────────────────────────────────────────────────────────────────
// FIX #1 + #2 : ajout de PHASE_START et FETCH_RESULT manquants

type EventType = 'STARTED' | 'PHASE_START' | 'FETCH_RESULT' | 'ROW_RESULT' | 'SUMMARY' | 'ERROR';
type Phase = 'LOADING_EXCEL' | 'FETCHING_DATA' | 'REGULARISING' | 'RETRY_PASS';

interface BulkProgressEvent {
  eventType:        EventType;
  currentPhase?:    Phase;       // FIX #2 — présent dans PHASE_START
  rowNumber?:       number;
  reference?:       string;
  amount?:          string;
  success?:         boolean;
  status?:          string;
  details?:         string;
  errorMessage?:    string;
  facturierName?:   string;      // FIX #2 — présent dans ROW_RESULT + FETCH_RESULT
  fspSolutionLabel?: string;     // FIX #2 — présent dans ROW_RESULT + FETCH_RESULT
  fetchSuccess?:    boolean;     // FIX #2 — présent dans FETCH_RESULT
  totalRows?:       number;
  processedSoFar?:  number;
  successSoFar?:    number;
  failedSoFar?:     number;
  progressPercent?: number;
  totalProcessed?:  number;
  totalSuccess?:    number;
  totalFailed?:     number;
  successRate?:     number;
}

// FIX #3 : ajout de facturierName + fspSolutionLabel dans RowResult
interface RowResult {
  rowNumber:       number;
  reference:       string;
  amount:          string;
  success:         boolean;
  status:          string;
  details:         string;
  errorMessage:    string;
  facturierName:   string;   // FIX #3
  fspSolutionLabel: string;  // FIX #3
}

// ─────────────────────────────────────────────────────────────────────────────

@Component({
  selector: 'app-bulk-wallet-sse',
  standalone: true,
  imports: [CommonModule],
  template: `
  <div class="max-w-4xl mx-auto">

    <!-- ══════════════════════════════════════════════════════════════════════ -->
    <!-- ZONE D'UPLOAD (visible si pas encore en cours ou terminé)             -->
    <!-- ══════════════════════════════════════════════════════════════════════ -->
    @if (phase() === 'idle') {
      <div class="bulk-card animate-slide-up">

        <div class="bulk-card__header">
          <div class="bulk-card__icon">
            <svg fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"
                d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/>
            </svg>
          </div>
          <div>
            <h2 class="bulk-card__title">Traitement en masse · Wallet</h2>
            <p class="bulk-card__subtitle">
              Colonnes requises :
              <code>reference</code> &amp; <code>amount</code>
            </p>
          </div>
        </div>

        <!-- Drop zone -->
        <div class="drop-zone"
             [class.drop-zone--active]="dragOver()"
             [class.drop-zone--filled]="!!selectedFile()"
             (click)="fileInput.click()"
             (dragover)="dragOver.set(true); $event.preventDefault()"
             (dragleave)="dragOver.set(false)"
             (drop)="onDrop($event)">

          <input #fileInput type="file" accept=".xlsx,.xls" class="hidden"
                 (change)="onFileChange($event)"/>

          @if (selectedFile()) {
            <div class="drop-zone__filled">
              <div class="file-icon">
                <svg fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                    d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/>
                </svg>
              </div>
              <p class="file-name">{{ selectedFile()!.name }}</p>
              <p class="file-size">{{ formatSize(selectedFile()!.size) }}</p>
              <button class="file-remove" (click)="selectedFile.set(null); $event.stopPropagation()">
                Supprimer
              </button>
            </div>
          } @else {
            <div class="drop-zone__empty">
              <div class="upload-icon">
                <svg fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"
                    d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12"/>
                </svg>
              </div>
              <p class="drop-label">Glissez votre fichier ici</p>
              <p class="drop-sublabel">ou <span class="drop-link">cliquez pour sélectionner</span></p>
              <p class="drop-hint">.xlsx / .xls — max 10 Mo</p>
            </div>
          }
        </div>

        @if (uploadError()) {
          <div class="error-banner">
            <svg class="w-4 h-4 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/>
            </svg>
            {{ uploadError() }}
          </div>
        }

        <button class="btn-launch" [disabled]="!selectedFile()" (click)="startStream()">
          <svg fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
              d="M13 10V3L4 14h7v7l9-11h-7z"/>
          </svg>
          Lancer le traitement en temps réel
        </button>

      </div>
    }

    <!-- ══════════════════════════════════════════════════════════════════════ -->
    <!-- PHASE STREAMING — progression + tableau temps réel                    -->
    <!-- FIX #4 : indicateur de phase courante ajouté                          -->
    <!-- ══════════════════════════════════════════════════════════════════════ -->
    @if (phase() === 'streaming' || phase() === 'done') {

      <div class="stream-panel animate-slide-up">

        <!-- En-tête avec compteurs live -->
        <div class="stream-header">
          <div class="stream-header__left">
            <div class="stream-status" [class.stream-status--done]="phase() === 'done'">
              @if (phase() === 'streaming') {
                <span class="pulse-dot"></span>
                En cours…
              } @else {
                <svg class="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="3" d="M5 13l4 4L19 7"/>
                </svg>
                Terminé
              }
            </div>

            <!-- FIX #4 — badge de phase courante (LOADING / FETCHING / REGULARISING) -->
            @if (phase() === 'streaming' && currentPhase()) {
              <span class="phase-badge" [class]="'phase-badge--' + currentPhase()">
                @switch (currentPhase()) {
                  @case ('LOADING_EXCEL')  { 📄 Chargement Excel }
                  @case ('FETCHING_DATA')  { 🔍 Récupération données }
                  @case ('REGULARISING')   { ⚡ Régularisation }
                }
              </span>
            }

            <span class="stream-filename">{{ selectedFile()?.name }}</span>
          </div>

          <!-- Compteurs -->
          <div class="counters">
            <div class="counter counter--total">
              <span class="counter__val">{{ processedSoFar() }}</span>
              <span class="counter__label">/ {{ totalRows() }}</span>
            </div>
            <div class="counter counter--success">
              <svg class="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="3" d="M5 13l4 4L19 7"/>
              </svg>
              {{ successSoFar() }}
            </div>
            <div class="counter counter--fail">
              <svg class="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="3" d="M6 18L18 6M6 6l12 12"/>
              </svg>
              {{ failedSoFar() }}
            </div>
          </div>
        </div>

        <!-- Barre de progression principale (phase REGULARISING / done) -->
        <div class="progress-track">
          <div class="progress-bar"
               [style.width.%]="progressPercent()"
               [class.progress-bar--done]="phase() === 'done'">
          </div>
        </div>
        <div class="progress-labels">
          <span>{{ progressPercent().toFixed(1) }}%</span>
          @if (phase() === 'done' && summaryData()) {
            <span>Taux de succès : {{ summaryData()!.successRate!.toFixed(1) }}%</span>
          }
        </div>

        <!-- FIX #4 — Barre de progression secondaire pendant FETCH_RESULT -->
        @if (currentPhase() === 'FETCHING_DATA' && totalRows() > 0) {
          <div class="fetch-progress-wrap">
            <span class="fetch-progress-label">
              Récupération : {{ fetchedSoFar() }} / {{ totalRows() }} lignes
            </span>
            <div class="fetch-progress-track">
              <div class="fetch-progress-bar"
                   [style.width.%]="fetchProgressPercent()">
              </div>
            </div>
          </div>
        }

        <!-- Tableau résultats temps réel -->
        <!-- FIX #3 — colonnes Facturier + FSP ajoutées -->
        <div class="results-table-wrap" #tableWrap>
          <table class="results-table">
            <thead>
              <tr>
                <th class="col-num">#</th>
                <th class="col-ref">Référence</th>
                <th class="col-amt">Montant</th>
                <th class="col-fac">Facturier</th>
                <th class="col-fsp">FSP</th>
                <th class="col-status">Statut</th>
                <th class="col-detail">Détails</th>
              </tr>
            </thead>
            <tbody>
              @for (row of rows(); track row.rowNumber) {
                <tr class="result-row" [class.result-row--success]="row.success" [class.result-row--fail]="!row.success">
                  <td class="col-num">{{ row.rowNumber }}</td>
                  <td class="col-ref font-mono">{{ row.reference }}</td>
                  <td class="col-amt font-mono">{{ row.amount }}</td>
                  <td class="col-fac">{{ row.facturierName || '—' }}</td>
                  <td class="col-fsp">{{ row.fspSolutionLabel || '—' }}</td>
                  <td class="col-status">
                    @if (row.success) {
                      <span class="badge badge--ok">✓ Succès</span>
                    } @else {
                      <span class="badge badge--ko">✗ Échec</span>
                    }
                  </td>
                  <td class="col-detail" [title]="row.details || row.errorMessage">
                    {{ row.details || row.errorMessage }}
                  </td>
                </tr>
              }
              <!-- FIX #5 — chargement-dots encapsulé dans un <div> (était display:flex sur <td>) -->
              @if (phase() === 'streaming') {
                <tr class="result-row result-row--loading">
                  <td colspan="7">
                    <div class="loading-row-inner">
                      <span class="loading-dots">
                        <span></span><span></span><span></span>
                      </span>
                      Traitement en cours…
                    </div>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>

        <!-- Résumé final + actions (uniquement phase done) -->
        @if (phase() === 'done' && summaryData()) {
          <div class="summary-bar animate-fade-in">
            <div class="summary-stat">
              <span class="summary-stat__val">{{ summaryData()!.totalProcessed }}</span>
              <span class="summary-stat__lbl">Traités</span>
            </div>
            <div class="summary-sep"></div>
            <div class="summary-stat summary-stat--ok">
              <span class="summary-stat__val">{{ summaryData()!.totalSuccess }}</span>
              <span class="summary-stat__lbl">Succès</span>
            </div>
            <div class="summary-sep"></div>
            <div class="summary-stat summary-stat--ko">
              <span class="summary-stat__val">{{ summaryData()!.totalFailed }}</span>
              <span class="summary-stat__lbl">Échecs</span>
            </div>
            <div class="summary-sep"></div>
            <div class="summary-stat">
              <span class="summary-stat__val">{{ summaryData()!.successRate!.toFixed(1) }}%</span>
              <span class="summary-stat__lbl">Taux succès</span>
            </div>
          </div>

          <div class="action-row">
            <button class="btn-export-main" (click)="exportCsv()">
              <svg fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                  d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"/>
              </svg>
              <span class="btn-export-main__label">Exporter</span>
              <span class="btn-export-main__badge">.xlsx</span>
            </button>
            <button class="btn-reset" (click)="reset()">
              <svg fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                  d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"/>
              </svg>
              Nouveau traitement
            </button>
          </div>
        }

      </div>
    }

  </div>

  <!-- ══════ STYLES SCOPED ══════════════════════════════════════════════════ -->
  <style>
    /* ── Carte principale upload ──────────────────────────────────────────── */
    .bulk-card {
      background: var(--card-bg, #fff);
      border: 1px solid var(--card-border, #e2e8f0);
      border-radius: 20px; padding: 28px;
      box-shadow: 0 4px 24px rgba(0,0,0,0.04);
    }
    .bulk-card__header { display: flex; align-items: center; gap: 16px; margin-bottom: 20px; }
    .bulk-card__icon {
      width: 44px; height: 44px;
      background: rgba(26,143,160,0.1); border-radius: 12px;
      display: flex; align-items: center; justify-content: center; flex-shrink: 0;
      color: var(--brand-teal, #1a8fa0);
    }
    .bulk-card__icon svg { width: 22px; height: 22px; }
    .bulk-card__title { font-family: 'Outfit', sans-serif; font-size: 15px; font-weight: 700; color: var(--text-primary, #1e2d3d); }
    .bulk-card__subtitle { font-size: 12px; color: var(--text-muted, #94a3b8); margin-top: 2px; }
    .bulk-card__subtitle code {
      font-family: 'JetBrains Mono', monospace;
      background: rgba(26,143,160,0.1); color: var(--brand-teal, #1a8fa0);
      padding: 1px 5px; border-radius: 4px; font-size: 11px;
    }

    /* ── Drop zone ────────────────────────────────────────────────────────── */
    .drop-zone {
      border: 2px dashed var(--card-border, #e2e8f0); border-radius: 16px;
      cursor: pointer; transition: all 0.2s; background: var(--surface-50, #f8fafc);
      margin-bottom: 16px; overflow: hidden;
    }
    .drop-zone:hover   { border-color: var(--brand-teal, #1a8fa0); }
    .drop-zone--active { border-color: var(--brand-teal, #1a8fa0); background: rgba(26,143,160,0.04); }
    .drop-zone--filled { border-color: rgba(26,143,160,0.4); border-style: solid; background: rgba(26,143,160,0.03); }
    .drop-zone__empty, .drop-zone__filled { padding: 40px 20px; text-align: center; }

    .upload-icon {
      width: 52px; height: 52px; background: var(--surface-200, #f1f5f9); border-radius: 14px;
      display: flex; align-items: center; justify-content: center; margin: 0 auto 12px;
      color: var(--text-muted, #94a3b8);
    }
    .upload-icon svg { width: 26px; height: 26px; }
    .drop-label    { font-size: 13px; font-weight: 600; color: var(--text-secondary, #475569); }
    .drop-sublabel { font-size: 12px; color: var(--text-muted, #94a3b8); margin-top: 4px; }
    .drop-link     { color: var(--brand-teal, #1a8fa0); }
    .drop-hint     { font-size: 10px; color: var(--text-muted, #94a3b8); margin-top: 10px; }

    .file-icon {
      width: 48px; height: 48px; background: rgba(26,143,160,0.1); border-radius: 12px;
      display: flex; align-items: center; justify-content: center; margin: 0 auto 10px;
      color: var(--brand-teal, #1a8fa0);
    }
    .file-icon svg { width: 24px; height: 24px; }
    .file-name   { font-size: 13px; font-weight: 600; color: var(--text-primary, #1e2d3d); }
    .file-size   { font-size: 11px; color: var(--text-muted, #94a3b8); margin-top: 2px; }
    .file-remove {
      font-size: 11px; color: #ef4444; margin-top: 6px; display: inline-block;
      background: none; border: none; cursor: pointer; text-decoration: underline;
    }

    /* ── Bouton lancer ────────────────────────────────────────────────────── */
    .btn-launch {
      width: 100%; display: flex; align-items: center; justify-content: center; gap: 8px;
      padding: 12px 20px; border-radius: 12px; font-size: 14px; font-weight: 600;
      background: linear-gradient(135deg, var(--brand-teal-dark, #147a8a), var(--brand-teal, #1a8fa0));
      color: #fff; border: none; cursor: pointer; transition: opacity 0.2s, transform 0.1s;
      box-shadow: 0 4px 12px rgba(26,143,160,0.3);
    }
    .btn-launch svg { width: 18px; height: 18px; }
    .btn-launch:disabled { opacity: 0.4; cursor: not-allowed; transform: none; }
    .btn-launch:not(:disabled):hover { opacity: 0.9; transform: translateY(-1px); }

    /* ── Error banner ─────────────────────────────────────────────────────── */
    .error-banner {
      display: flex; align-items: center; gap: 8px; padding: 10px 14px;
      background: rgba(239,68,68,0.07); border: 1px solid rgba(239,68,68,0.2);
      border-radius: 10px; color: #dc2626; font-size: 13px; margin-bottom: 14px;
    }

    /* ── Panneau streaming ────────────────────────────────────────────────── */
    .stream-panel {
      background: var(--card-bg, #fff); border: 1px solid var(--card-border, #e2e8f0);
      border-radius: 20px; overflow: hidden; box-shadow: 0 4px 24px rgba(0,0,0,0.04);
    }
    .stream-header {
      display: flex; align-items: center; justify-content: space-between;
      padding: 16px 20px; border-bottom: 1px solid var(--card-border, #e2e8f0);
      background: var(--surface-50, #f8fafc); gap: 12px; flex-wrap: wrap;
    }
    .stream-header__left { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }

    .stream-status {
      display: flex; align-items: center; gap: 6px;
      font-size: 11px; font-weight: 700; letter-spacing: 0.05em; text-transform: uppercase;
      padding: 4px 10px; border-radius: 20px;
      background: rgba(234,179,8,0.1); color: #ca8a04;
      border: 1px solid rgba(234,179,8,0.25);
    }
    .stream-status--done { background: rgba(16,185,129,0.1); color: #059669; border-color: rgba(16,185,129,0.25); }
    .stream-status svg { width: 12px; height: 12px; }

    .pulse-dot {
      width: 7px; height: 7px; border-radius: 50%; background: #ca8a04;
      animation: pulse 1.2s infinite;
    }
    @keyframes pulse {
      0%,100% { transform: scale(1); opacity: 1; }
      50%      { transform: scale(1.4); opacity: 0.6; }
    }

    /* FIX #4 — badge de phase */
    .phase-badge {
      font-size: 10px; font-weight: 600; padding: 3px 9px; border-radius: 20px;
      border: 1px solid transparent; white-space: nowrap;
    }
    .phase-badge--LOADING_EXCEL  { background: rgba(99,102,241,0.1); color: #4f46e5; border-color: rgba(99,102,241,0.25); }
    .phase-badge--FETCHING_DATA  { background: rgba(245,158,11,0.1); color: #d97706; border-color: rgba(245,158,11,0.25); }
    .phase-badge--REGULARISING   { background: rgba(26,143,160,0.1); color: var(--brand-teal, #1a8fa0); border-color: rgba(26,143,160,0.25); }

    .stream-filename {
      font-size: 12px; font-weight: 500; color: var(--text-secondary, #475569);
      font-family: monospace; max-width: 240px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
    }

    .counters { display: flex; align-items: center; gap: 8px; }
    .counter {
      display: flex; align-items: center; gap: 4px; padding: 4px 10px;
      border-radius: 20px; font-size: 12px; font-weight: 700;
    }
    .counter svg { width: 11px; height: 11px; }
    .counter--total   { background: var(--surface-200, #f1f5f9); color: var(--text-secondary, #475569); }
    .counter__val     { font-size: 13px; }
    .counter__label   { font-size: 11px; opacity: 0.7; }
    .counter--success { background: rgba(16,185,129,0.1); color: #059669; }
    .counter--fail    { background: rgba(239,68,68,0.1);  color: #dc2626; }

    .progress-track { height: 5px; background: var(--surface-200, #f1f5f9); overflow: hidden; }
    .progress-bar {
      height: 100%;
      background: linear-gradient(90deg, var(--brand-teal-dark, #147a8a), var(--brand-teal, #1a8fa0));
      transition: width 0.4s cubic-bezier(0.4,0,0.2,1);
    }
    .progress-bar--done { background: linear-gradient(90deg, #059669, #34d399); }
    .progress-labels {
      display: flex; justify-content: space-between; padding: 4px 20px;
      font-size: 10px; color: var(--text-muted, #94a3b8);
      border-bottom: 1px solid var(--card-border, #e2e8f0);
    }

    /* FIX #4 — barre de progression fetch secondaire */
    .fetch-progress-wrap {
      padding: 6px 20px 8px;
      border-bottom: 1px solid var(--card-border, #e2e8f0);
      background: var(--surface-50, #f8fafc);
    }
    .fetch-progress-label {
      font-size: 10px; color: #d97706; font-weight: 600; display: block; margin-bottom: 4px;
    }
    .fetch-progress-track { height: 3px; background: var(--surface-200, #f1f5f9); border-radius: 2px; overflow: hidden; }
    .fetch-progress-bar {
      height: 100%; border-radius: 2px;
      background: linear-gradient(90deg, #d97706, #fbbf24);
      transition: width 0.3s ease;
    }

    /* ── Tableau résultats ────────────────────────────────────────────────── */
    .results-table-wrap { overflow-x: auto; max-height: 380px; overflow-y: auto; }
    .results-table { width: 100%; border-collapse: collapse; }
    .results-table thead { position: sticky; top: 0; z-index: 1; background: var(--surface-50, #f8fafc); }
    .results-table th {
      padding: 10px 14px; text-align: left;
      font-size: 10px; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase;
      color: var(--text-muted, #94a3b8); border-bottom: 1px solid var(--card-border, #e2e8f0); white-space: nowrap;
    }
    .result-row td {
      padding: 8px 14px; font-size: 12px; color: var(--text-primary, #1e2d3d);
      border-bottom: 1px solid var(--surface-100, #f1f5f9); vertical-align: middle;
    }
    .result-row:hover td { background: var(--surface-50, #f8fafc); }
    .result-row--success td:first-child { border-left: 3px solid #34d399; }
    .result-row--fail    td:first-child { border-left: 3px solid #f87171; }

    /* FIX #5 — loading row : wrapper div pour le flex, pas le <td> lui-même */
    .result-row--loading td { padding: 0; }
    .loading-row-inner {
      display: flex; align-items: center; gap: 10px;
      padding: 14px 20px; color: var(--text-muted, #94a3b8); font-size: 12px;
    }

    .col-num    { width: 40px;  }
    .col-ref    { min-width: 120px; }
    .col-amt    { width: 100px; }
    .col-fac    { min-width: 110px; }   /* FIX #3 */
    .col-fsp    { min-width: 110px; }   /* FIX #3 */
    .col-status { width: 90px;  }
    .col-detail { max-width: 220px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

    .badge { display: inline-flex; align-items: center; padding: 2px 8px; border-radius: 20px; font-size: 10px; font-weight: 700; letter-spacing: 0.03em; }
    .badge--ok { background: rgba(16,185,129,0.1); color: #059669; }
    .badge--ko { background: rgba(239,68,68,0.1);  color: #dc2626; }

    .loading-dots { display: inline-flex; gap: 3px; }
    .loading-dots span {
      width: 5px; height: 5px; background: var(--text-muted, #94a3b8); border-radius: 50%;
      animation: dotBounce 1.2s infinite;
    }
    .loading-dots span:nth-child(2) { animation-delay: 0.2s; }
    .loading-dots span:nth-child(3) { animation-delay: 0.4s; }
    @keyframes dotBounce {
      0%,80%,100% { transform: translateY(0); }
      40%          { transform: translateY(-4px); }
    }

    /* ── Résumé final ─────────────────────────────────────────────────────── */
    .summary-bar {
      display: flex; align-items: center; justify-content: center;
      padding: 16px 20px; background: var(--surface-50, #f8fafc);
      border-top: 1px solid var(--card-border, #e2e8f0); flex-wrap: wrap; gap: 4px;
    }
    .summary-stat { text-align: center; padding: 8px 20px; display: flex; flex-direction: column; align-items: center; }
    .summary-stat__val { font-family: 'Outfit', sans-serif; font-size: 22px; font-weight: 800; color: var(--text-primary, #1e2d3d); }
    .summary-stat__lbl { font-size: 10px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.06em; color: var(--text-muted, #94a3b8); margin-top: 2px; }
    .summary-stat--ok .summary-stat__val { color: #059669; }
    .summary-stat--ko .summary-stat__val { color: #dc2626; }
    .summary-sep { width: 1px; height: 36px; background: var(--card-border, #e2e8f0); margin: 0 4px; }

    .action-row {
      display: flex; align-items: center; gap: 10px; padding: 14px 20px;
      border-top: 1px solid var(--card-border, #e2e8f0); flex-wrap: wrap;
    }
    .btn-export-main {
      display: inline-flex; align-items: center; gap: 8px; padding: 9px 18px; border-radius: 10px;
      font-size: 13px; font-weight: 700;
      background: linear-gradient(135deg, var(--brand-teal-dark, #147a8a), var(--brand-teal, #1a8fa0));
      color: #fff; border: none; cursor: pointer;
      transition: opacity 0.15s, transform 0.1s;
      box-shadow: 0 3px 10px rgba(26,143,160,0.28);
    }
    .btn-export-main svg { width: 15px; height: 15px; opacity: 0.9; }
    .btn-export-main__label { letter-spacing: 0.01em; }
    .btn-export-main__badge {
      font-size: 10px; font-weight: 700; letter-spacing: 0.06em; text-transform: uppercase;
      background: rgba(255,255,255,0.2); padding: 2px 6px; border-radius: 6px;
      font-family: 'JetBrains Mono', monospace;
    }
    .btn-export-main:hover { opacity: 0.9; transform: translateY(-1px); }
    .btn-export-main:active { transform: translateY(0); }

    .btn-reset {
      display: inline-flex; align-items: center; gap: 6px; padding: 8px 16px; border-radius: 10px;
      font-size: 12px; font-weight: 600; background: none; color: var(--text-muted, #94a3b8);
      border: 1px solid transparent; cursor: pointer; transition: all 0.15s; margin-left: auto;
    }
    .btn-reset svg { width: 14px; height: 14px; }
    .btn-reset:hover { color: var(--text-secondary, #475569); background: var(--surface-100, #f8fafc); }

    .animate-slide-up { animation: slideUp 0.3s ease both; }
    .animate-fade-in  { animation: fadeIn 0.4s ease both; }
    @keyframes slideUp { from { opacity:0; transform:translateY(12px); } to { opacity:1; transform:none; } }
    @keyframes fadeIn  { from { opacity:0; } to { opacity:1; } }

    .font-mono { font-family: 'JetBrains Mono', 'Fira Code', monospace; }
    .hidden { display: none; }
  </style>
  `
})
export class BulkWalletSseComponent implements OnDestroy, AfterViewChecked {

  @ViewChild('tableWrap') tableWrap!: ElementRef<HTMLDivElement>;

  private authSvc    = inject(AuthService);
  private ngZone     = inject(NgZone);
  private apiBaseUrl = '/api/regularisation';

  // ── État ──────────────────────────────────────────────────────────────────

  phase         = signal<'idle' | 'streaming' | 'done'>('idle');
  selectedFile  = signal<File | null>(null);
  dragOver      = signal(false);
  uploadError   = signal('');

  // FIX #4 — phase courante du traitement côté backend
  currentPhase    = signal<Phase | null>(null);

  totalRows       = signal(0);
  processedSoFar  = signal(0);
  successSoFar    = signal(0);
  failedSoFar     = signal(0);
  progressPercent = signal(0);

  // FIX #4 — suivi de la phase FETCH_RESULT
  fetchedSoFar        = signal(0);
  fetchProgressPercent = computed(() =>
    this.totalRows() > 0 ? Math.min((this.fetchedSoFar() / this.totalRows()) * 100, 100) : 0
  );

  rows        = signal<RowResult[]>([]);
  summaryData = signal<BulkProgressEvent | null>(null);

  private shouldScrollDown = false;

  // ── Upload & démarrage SSE ────────────────────────────────────────────────

  startStream(): void {
    const file = this.selectedFile();
    if (!file) return;
    this.uploadError.set('');

    const token    = this.authSvc.getToken();
    const formData = new FormData();
    formData.append('file', file);

    this.ngZone.run(() => {
      this.phase.set('streaming');
      this.rows.set([]);
      this.processedSoFar.set(0);
      this.successSoFar.set(0);
      this.failedSoFar.set(0);
      this.progressPercent.set(0);
      this.totalRows.set(0);
      this.summaryData.set(null);
      this.currentPhase.set(null);    // FIX #4
      this.fetchedSoFar.set(0);       // FIX #4
    });

    this.ngZone.runOutsideAngular(() => {
      fetch(`${this.apiBaseUrl}/process/bulk/stream`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` },
        body: formData
      })
      .then(response => {
        if (!response.ok || !response.body) {
          throw new Error(`Erreur HTTP ${response.status}`);
        }

        const reader  = response.body.getReader();
        const decoder = new TextDecoder();
        let   buffer  = '';

        const pump = (): Promise<void> => reader.read().then(({ done, value }) => {
          if (done) {
            this.ngZone.run(() => {
              if (this.phase() === 'streaming') this.phase.set('done');
            });
            return;
          }

          buffer += decoder.decode(value, { stream: true });

          // Les événements SSE sont délimités par "\n\n"
          const parts = buffer.split('\n\n');
          buffer = parts.pop() ?? '';

          for (const part of parts) {
            const dataLine = part.split('\n').find(l => l.startsWith('data:'));
            if (!dataLine) continue;
            const json = dataLine.slice(5).trim();
            if (!json) continue;
            try {
              const evt: BulkProgressEvent = JSON.parse(json);
              this.ngZone.run(() => this.handleEvent(evt));
            } catch { /* ignorer JSON invalide */ }
          }

          return pump();
        });

        return pump();
      })
      .catch(err => {
        this.ngZone.run(() => {
          this.uploadError.set(err?.message ?? 'Erreur de connexion au serveur');
          this.phase.set('idle');
        });
      });
    });
  }

  private handleEvent(evt: BulkProgressEvent): void {
    // Toujours appelé depuis ngZone.run() → safe pour les signaux Angular

    switch (evt.eventType) {

      // ── FIX #1 : PHASE_START — mettre à jour l'indicateur de phase ──────
      case 'PHASE_START':
        if (evt.currentPhase) {
          this.currentPhase.set(evt.currentPhase);
        }
        if (evt.totalRows) {
          this.totalRows.set(evt.totalRows);
        }
        break;

      case 'STARTED':
        this.totalRows.set(evt.totalRows ?? 0);
        this.fetchedSoFar.set(0);
        break;

      // ── FIX #1 : FETCH_RESULT — progressions de la phase 2 ──────────────
      case 'FETCH_RESULT':
        this.fetchedSoFar.update(n => n + 1);
        break;

      case 'ROW_RESULT':
        this.processedSoFar.set(evt.processedSoFar ?? 0);
        this.successSoFar.set(evt.successSoFar ?? 0);
        this.failedSoFar.set(evt.failedSoFar ?? 0);
        this.progressPercent.set(Math.min(evt.progressPercent ?? 0, 100));

        // FIX #3 : capturer facturierName + fspSolutionLabel
        this.rows.update(rows => [...rows, {
          rowNumber:        evt.rowNumber       ?? 0,
          reference:        evt.reference       ?? '',
          amount:           evt.amount          ?? '',
          success:          evt.success         ?? false,
          status:           evt.status          ?? '',
          details:          evt.details         ?? '',
          errorMessage:     evt.errorMessage    ?? '',
          facturierName:    evt.facturierName   ?? '',   // FIX #3
          fspSolutionLabel: evt.fspSolutionLabel ?? ''  // FIX #3
        }]);
        this.shouldScrollDown = true;
        break;

      case 'SUMMARY':
        this.summaryData.set(evt);
        this.progressPercent.set(100);
        this.phase.set('done');
        this.currentPhase.set(null);
        break;

      case 'ERROR':
        this.uploadError.set(evt.errorMessage ?? 'Erreur inconnue');
        this.phase.set('idle');
        this.currentPhase.set(null);
        break;
    }
  }

  // ── Auto-scroll tableau ───────────────────────────────────────────────────

  ngAfterViewChecked(): void {
    if (this.shouldScrollDown && this.tableWrap?.nativeElement) {
      const el = this.tableWrap.nativeElement;
      el.scrollTop = el.scrollHeight;
      this.shouldScrollDown = false;
    }
  }

  // ── Fichier ───────────────────────────────────────────────────────────────

  onFileChange(e: Event): void {
    const f = (e.target as HTMLInputElement).files?.[0];
    if (f) this.selectedFile.set(f);
  }

  onDrop(e: DragEvent): void {
    e.preventDefault();
    this.dragOver.set(false);
    const f = e.dataTransfer?.files?.[0];
    if (f && (f.name.endsWith('.xlsx') || f.name.endsWith('.xls'))) {
      this.selectedFile.set(f);
    } else {
      this.uploadError.set('Format invalide. Utilisez un fichier .xlsx ou .xls');
    }
  }

  formatSize(bytes: number): string {
    if (bytes < 1024)        return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  // ── Export XLSX (xlsx-js-style) ───────────────────────────────────────────
  // Import statique — obligatoire, xlsx-js-style ne supporte pas dynamic import

  exportCsv(): void {
    const data = this.rows();
    if (!data.length) return;
    (() => {

      // ── Palette couleurs ────────────────────────────────────────────────
      const COLOR_HEADER_BG   = '1A8FA0';   // teal brand
      const COLOR_HEADER_FG   = 'FFFFFF';
      const COLOR_SUCCESS_BG  = 'E6F9F0';   // vert pastel
      const COLOR_SUCCESS_FG  = '166534';   // vert foncé
      const COLOR_FAIL_BG     = 'FEE2E2';   // rouge pastel
      const COLOR_FAIL_FG     = '991B1B';   // rouge foncé
      const COLOR_BORDER      = 'D1D5DB';

      // ── Données ─────────────────────────────────────────────────────────
      const COLS = ['Référence', 'Montant (millimes)', 'Facturier', 'FSP Solution', 'Statut'];
      const rows = data.map(r => [
        r.reference,
        r.amount,
        r.facturierName   || '—',
        r.fspSolutionLabel || '—',
        r.success ? '✓  Succès' : '✗  Échec'
      ]);

      const wsData = [COLS, ...rows];
      const ws     = XLSX.utils.aoa_to_sheet(wsData);

      // ── Largeurs colonnes ────────────────────────────────────────────────
      ws['!cols'] = [
        { wch: 22 },  // Référence
        { wch: 18 },  // Montant
        { wch: 16 },  // Facturier
        { wch: 18 },  // FSP Solution
        { wch: 14 },  // Statut
      ];

      const borderStyle = {
        top:    { style: 'thin', color: { rgb: COLOR_BORDER } },
        bottom: { style: 'thin', color: { rgb: COLOR_BORDER } },
        left:   { style: 'thin', color: { rgb: COLOR_BORDER } },
        right:  { style: 'thin', color: { rgb: COLOR_BORDER } },
      };

      // ── Style en-tête ────────────────────────────────────────────────────
      const headerStyle = {
        font:      { bold: true, color: { rgb: COLOR_HEADER_FG }, sz: 11 },
        fill:      { patternType: 'solid', fgColor: { rgb: COLOR_HEADER_BG } },
        alignment: { horizontal: 'center', vertical: 'center' },
        border:    borderStyle,
      };

      COLS.forEach((_, ci) => {
        const ref = XLSX.utils.encode_cell({ r: 0, c: ci });
        if (ws[ref]) ws[ref].s = headerStyle;
      });

      // ── Styles lignes données ────────────────────────────────────────────
      rows.forEach((row, ri) => {
        const isSuccess = data[ri].success;
        const rowStyle = {
          font:      { color: { rgb: isSuccess ? COLOR_SUCCESS_FG : COLOR_FAIL_FG }, sz: 10 },
          fill:      { patternType: 'solid', fgColor: { rgb: isSuccess ? COLOR_SUCCESS_BG : COLOR_FAIL_BG } },
          alignment: { vertical: 'center' },
          border:    borderStyle,
        };
        const statusStyle = {
          ...rowStyle,
          font:      { bold: true, color: { rgb: isSuccess ? COLOR_SUCCESS_FG : COLOR_FAIL_FG }, sz: 10 },
          alignment: { horizontal: 'center', vertical: 'center' },
        };

        row.forEach((_, ci) => {
          const ref = XLSX.utils.encode_cell({ r: ri + 1, c: ci });
          if (ws[ref]) ws[ref].s = ci === 4 ? statusStyle : rowStyle;
        });
      });

      // ── Hauteur lignes ───────────────────────────────────────────────────
      ws['!rows'] = [{ hpt: 24 }, ...rows.map(() => ({ hpt: 20 }))];

      // ── Génération fichier ───────────────────────────────────────────────
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'Régularisations');
      XLSX.writeFile(wb, `regularisation_wallet_${this.today()}.xlsx`);
    })();
  }



  private today(): string {
    return new Date().toISOString().slice(0, 10);
  }

  // ── Reset ─────────────────────────────────────────────────────────────────

  reset(): void {
    this.phase.set('idle');
    this.selectedFile.set(null);
    this.rows.set([]);
    this.summaryData.set(null);
    this.uploadError.set('');
    this.progressPercent.set(0);
    this.processedSoFar.set(0);
    this.successSoFar.set(0);
    this.failedSoFar.set(0);
    this.totalRows.set(0);
    this.currentPhase.set(null);    // FIX #4
    this.fetchedSoFar.set(0);       // FIX #4
  }

  ngOnDestroy(): void { /* fetch reader s'arrête automatiquement */ }
}
