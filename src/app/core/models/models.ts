// ─── Auth ────────────────────────────────────────────────────────────────────
export interface LoginRequest { username: string; password: string; }
export interface LoginResponse { accessToken: string; refreshToken: string; tokenType: string; username: string; roles: string[]; }

// ─── User ────────────────────────────────────────────────────────────────────
export interface UserSummaryResponse { id: number; username: string; email: string; }
export interface UserResponse { id: number; username: string; email: string; firstName: string; lastName: string; phoneNumber: string; active: boolean; enabled: boolean; emailVerified: boolean; roles: string[]; createdBy: UserSummaryResponse | null; createdAt: string; updatedAt: string; lastLoginAt: string; }
export interface UserRequest { username: string; email: string; password?: string; firstName?: string; lastName?: string; phoneNumber?: string; roles: string[]; active?: boolean; }
export interface CreateAdminRequest { username: string; email: string; password: string; firstName?: string; lastName?: string; phoneNumber?: string; }

// ─── Regularisation ──────────────────────────────────────────────────────────
export interface RegularisationRequest { reference: string; amount: number; type?: 'WALLET' | 'CARTE' | 'VIREMENT'; ticketNumber?: string; }
export interface RegularisationResponse { success: boolean; status: string; details: string; type: 'WALLET' | 'CARTE' | 'VIREMENT'; sourceAccount?: string; }

// ─── Carte ────────────────────────────────────────────────────────────────────
export interface RegularisationCarteRequest { reference: string; amount: string; ticketNumber?: string; }
export interface RegularisationCarteResponse { success: boolean; status: string; details: string; facturierName: string; pan: string; approvalCode: string; depositedAmount: number; paymentState: string; }
export interface RegularisationCarteStatsResponse { id: number; reference: string; amount: string; status: 'SUCCESS' | 'FAILED'; processedBy: string; processedAt: string; errorMessage: string; facturierName: string; pan: string; approvalCode: string; depositedAmount: number; orderId: string; }
export interface RegularisationCarteFilterRequest { facturierName?: string; status?: string; processedBy?: string; pan?: string; dateFrom?: string; dateTo?: string; }
export interface FailedRegularisationCarteResponse { id: number; reference: string; amount: string; errorMessage: string; processedBy: string; failedAt: string; facturierName: string; orderId: string; pan: string; approvalCode: string; resolved: boolean; }
export interface BulkRegularisationCarteResponse { totalProcessed: number; totalSuccess: number; totalFailed: number; results: BulkCarteResult[]; }
export interface BulkCarteResult { rowNumber: number; reference: string; amount: string; success: boolean; status: string; details: string; errorMessage: string; pan: string; approvalCode: string; }

// ─── Invoice ──────────────────────────────────────────────────────────────────
export interface InvoiceDataResponse { reference: string; amount: string; recordType: string; service: string; recordId: string; paymentStatus: string; originalAmount: string; paymentId: string; paymentAmount: string; paymentDate: string; paymentMethodCode: string; fspSolutionCode: string; fspSolutionLabel: string; paymentMean: string; fspName: string; canalCode: string; canalLabel: string; destinationAccount: string; invoiceReference: string; facturierName: string; transactionCode: string; sourceAccount: string; duplicateCount: number; readyToRegularise: boolean; notReadyReason: string; ttcAmount: string; originAmount: string; taxAmount: string; addedAmount: string; }

// ─── Stats Wallet ─────────────────────────────────────────────────────────────
export interface RegularisationStatsResponse { id: number; reference: string; amount: string; status: 'SUCCESS' | 'FAILED'; processedBy: string; processedAt: string; errorMessage: string; facturierName: string; fspSolutionLabel: string; transactionCode: string; type: 'WALLET' | 'CARTE'; sourceAccount?: string; }
export interface RegularisationStatsFilter { facturierName?: string; fspSolutionLabel?: string; status?: string; processedBy?: string; dateFrom?: string; dateTo?: string; }

// ─── Dashboard ────────────────────────────────────────────────────────────────
export interface GroupMetric { label: string; total: number; success: number; failed: number; successRate: number; }
export interface DashboardStatsResponse { totalTransactions: number; totalSuccess: number; totalFailed: number; successRate: number; dailyCount: number; weeklyCount: number; monthlyCount: number; byFsp: GroupMetric[]; byFacturier: GroupMetric[]; }

// ─── Failed Wallet ────────────────────────────────────────────────────────────
export interface FailedRegularisationResponse {
  id: number;
  reference: string;
  amount: string;
  errorMessage: string;
  processedBy: string;
  failedAt: string;
  facturierName: string;
  fspSolutionLabel: string;
  transactionCode: string;
  /** Numéro de wallet source masqué (IdWalletProviderMasked) — ajouté v2 */
  sourceAccount?: string;
  resolved: boolean;
  type: 'WALLET' | 'CARTE';
}

// ─── Bulk Wallet ──────────────────────────────────────────────────────────────
export interface BulkRegularisationResponse { totalProcessed: number; totalSuccess: number; totalFailed: number; type?: string; results: BulkResult[]; }
export interface BulkResult { rowNumber?: number; reference: string; amount: string; success: boolean; status: string; details: string; errorMessage?: string; }

// ─── Admin ────────────────────────────────────────────────────────────────────
export interface AdminStats { totalUsers: number; activeUsers: number; }
export interface ApiResponse<T> { success: boolean; message: string; data: T; }

// ─── User Activity Stats (Admin view) ────────────────────────────────────────
export interface UserDailyActivity { date: string; count: number; }
export interface UserActivityStats {
  userId: number;
  username: string;
  email: string;
  totalProcessed: number;
  totalSuccess: number;
  totalFailed: number;
  successRate: number;
  dailyActivity: UserDailyActivity[];
  todayCount: number;
  weeklyCount: number;
  monthlyCount: number;
}

// ─── Virement ─────────────────────────────────────────────────────────────────
export interface RegularisationVirementRequest { reference: string; amount: string; sourceAccount: string; authorizationCode: string; }
export interface RegularisationVirementResponse { success: boolean; status: string; details: string; type: 'VIREMENT'; sourceAccount: string; authorizationCode: string; }
export interface RegularisationVirementStatsResponse { id: number; reference: string; amount: string; status: 'SUCCESS' | 'FAILED'; processedBy: string; processedAt: string; errorMessage: string; facturierName: string; sourceAccount: string; authorizationCode: string; type: 'VIREMENT'; }
export interface RegularisationVirementFilterRequest { facturierName?: string; status?: string; processedBy?: string; dateFrom?: string; dateTo?: string; }
export interface FailedRegularisationVirementResponse { id: number; reference: string; amount: string; errorMessage: string; processedBy: string; failedAt: string; facturierName: string; sourceAccount: string; authorizationCode: string; resolved: boolean; type: 'VIREMENT'; }

// ─── Helpdesk ─────────────────────────────────────────────────────────────────
export interface HelpdeskTicketResponse {
  id: number;
  ticketNumber: string;
  type: 'CARTE' | 'WALLET';
  // Snapshot régularisation
  reference: string;
  amount: string;
  status: 'SUCCESS' | 'FAILED';
  facturierName: string;
  errorMessage: string;
  // Spécifique CARTE
  pan?: string;
  approvalCode?: string;
  orderId?: string;
  depositedAmount?: number;
  // Spécifique WALLET
  fspSolutionLabel?: string;
  transactionCode?: string;
  sourceAccount?: string;
  // Audit
  createdBy: string;
  createdAt: string;
}
