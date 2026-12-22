export type TransactionType = 'income' | 'expense';

// Free text categories allowing custom user categories
export type TransactionCategory = string;

// Income payment methods (strict)
export type IncomePaymentMethod = 'Dinheiro' | 'Transferência Bancária';

// All payment methods
export type PaymentMethod =
  | 'Dinheiro'
  | 'Transferência Bancária'
  | 'MB WAY'
  | 'Cartão MB / Débito'
  | 'Cartão de Crédito'
  | 'Débito Direto'
  | string;

export type RecurrenceFrequency = 'monthly' | 'yearly' | 'quarterly' | 'weekly';

// 3 Exact Income Origins
export type IncomeOrigin =
  | 'Fonte de Rendimento Mensal'
  | 'Dinheiro Digital'
  | 'Dinheiro Guardado (Físico)';

export const DEFAULT_INCOME_ORIGINS: readonly IncomeOrigin[] = [
  'Fonte de Rendimento Mensal',
  'Dinheiro Digital',
  'Dinheiro Guardado (Físico)',
] as const;

// 2 Exact Expense Fund Origins
export type ExpenseOrigin = 'Dinheiro Digital' | 'Dinheiro Físico (Guardado)';

export const DEFAULT_EXPENSE_ORIGINS: readonly ExpenseOrigin[] = [
  'Dinheiro Digital',
  'Dinheiro Físico (Guardado)',
] as const;

export type EffortLevel = 'rapido' | 'trabalhoso' | 'muito_esforco';

export interface Transaction {
  id: string;
  description: string;
  amount: number;
  type: TransactionType;
  category: TransactionCategory;
  paymentMethod: PaymentMethod;
  date: string; // YYYY-MM-DD
  notes?: string;
  createdAt: string;

  // Dual Cash balance, fund origin & tags
  accountSource?: 'digital' | 'fisico'; // digital (Revolut, MB WAY, Banco) vs físico (Cofre / Numerário)
  fundOrigin?: IncomeOrigin | ExpenseOrigin | string; // Origem do Fundo selecionada
  tags?: string[]; // e.g. ['Revolut'], ['MB WAY'], ['Crédito Agrícola'], ['Numerário']

  // Freelancer service mapping & effort
  effortLevel?: EffortLevel;
  serviceCategory?: string;
  receiptAttachment?: string; // Puter.fs file path or data url
  
  // Recurring subscriptions & calendar reminders
  isRecurring?: boolean;
  renewalDate?: string; // YYYY-MM-DD for the next billing
  frequency?: RecurrenceFrequency;
  reminderDaysBefore?: number; // default: 3
  serviceUrl?: string;

  // Linked Juro Real ID (sincronização automática com aba % Juros)
  linkedJuroId?: string;
}

export interface PendingReceivable {
  id: string;
  clientName: string;
  amount: number;
  serviceDescription: string;
  serviceCategory?: string;
  effortLevel?: EffortLevel;
  status: 'pendente' | 'pago';
  proposalFileName?: string;
  proposalFilePath?: string;
  proposalDataUrl?: string;
  receiptFileName?: string;
  receiptFilePath?: string;
  receiptDataUrl?: string;
  dueDate?: string;
  paidAt?: string;
  createdAt: string;
}

export interface FinancialGoal {
  id: string;
  title: string;
  targetAmount: number;
  currentAmount: number;
  category: string;
  deadlineDate?: string;
  iconName?: string;
  colorTheme?: string;
  isCompleted?: boolean;
}

// ----------------------------------------------------
// SERVIÇOS & PLANOS DIGITALANGELO (GESTÃO DINÂMICA)
// ----------------------------------------------------
export type ServiceEffortLevel = 'baixo' | 'normal' | 'alto';

export interface DigitalAngeloService {
  id: string;
  name: string;
  recommendedPrice: number;
  description: string;
  effortLevel: ServiceEffortLevel; // 🟢 Baixo Esforço / Rápido, 🟡 Esforço Normal, 🔴 Alto Esforço / Exigente
  isCustom?: boolean;
  createdAt?: string;
}

export interface CategoryBudget {
  category: TransactionCategory;
  monthlyLimit: number;
}

export type CurrencyCode = 'EUR' | 'USD' | 'GBP' | 'BRL';

export interface CurrencyConfig {
  code: CurrencyCode;
  symbol: string;
  position: 'before' | 'after';
  label: string;
}

export interface UserFinancialProfile {
  id?: string;
  name: string;
  email: string;
  
  // Dual Balance: Digital vs Físico
  saldoPos: number; // Saldo Digital / Conta Corrente principal
  saldoDigital?: number; // Alias explícito para Dinheiro Digital
  saldoFisico?: number; // Dinheiro Físico / Cofre (não somado ao total por defeito)
  includePhysicalInTotal?: boolean; // Se true, soma temporariamente o valor físico ao saldo geral

  // Orçamento teto para o indicador "Posso Comprar?"
  monthlyBudgetCeiling?: number; // Ex: 1000 € (editável)

  salvaguarda: number; // Valor Acumulado / Atual na Salvaguarda
  salvaguardaTarget: number; // Objetivo / Meta da Salvaguarda (ex: 1.000 €)
  salvaguardaActiveThisMonth: boolean; // Se a salvaguarda está ativa neste mês
  pausedMonths?: string[]; // Lista de meses com salvaguarda pausada (ex: ['2026-10'])
  monthlySavingsTarget: number;
  currency: CurrencyCode;
  avatarUrl?: string;
  lastUpdated: string;
  userId?: string;
}

export interface DiagnosticTestResult {
  id: number;
  name: string;
  description: string;
  status: 'idle' | 'running' | 'success' | 'error';
  message?: string;
  durationMs?: number;
  details?: string;
}

export interface CloudConfigState {
  provider: 'puter' | 'local';
  isConnected: boolean;
  isConfigured: boolean;
  lastSyncedAt?: string;
  syncError?: string;
  userEmail?: string;
  userId?: string;
  username?: string;
  url?: string;
  anonKey?: string;
}

export type SupabaseConfigState = CloudConfigState;

// ----------------------------------------------------
// CONTA REMUNERADA & JUROS (2,75% TANB - 0% IRS)
// ----------------------------------------------------
export const TAXA_JUROS_ANUAL = 0.0275;
export const TAXA_JUROS_LABEL = '2,75%';
export const DEFAULT_JUROS_DESCRIPTION = `Juros Bancários Recebidos (${TAXA_JUROS_LABEL})`;

export type JurosMovimentoType = 'deposito' | 'juro_dia_1';

export interface JurosMovimento {
  id: string;
  date: string; // YYYY-MM-DD
  description: string;
  type: JurosMovimentoType;
  amount: number;
  createdAt: string;
}

// ----------------------------------------------------
// META & POUPANÇA REAL (VALORES REAIS EM EUROS - SEM PERCENTAGENS)
// ----------------------------------------------------
export interface MetaPoupancaRegisto {
  id: string;
  date: string; // YYYY-MM-DD
  note: string;
  amount: number;
  createdAt: string;
}

export interface MetaPoupancaRealDados {
  metaDefinida: number;
  registos: MetaPoupancaRegisto[];
  updatedAt: string;
}

// ----------------------------------------------------
// ENVELOPES DE PLANOS ANUAIS (DUPLO BOLSO - SEM PERCENTAGENS)
// ----------------------------------------------------
export interface EnvelopeAnual {
  id: string;
  name: string;
  annualPlanAmount: number; // Valor do Plano Anual (€)
  safetyReserveAmount: number; // Reserva de Segurança Extra (€)
  accumulatedAmount: number; // Total já alocado no envelope (€)
  renewalsCount: number; // Ciclos anuais pagos/renovados
  lastRenewedAt?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface EnvelopesAnuaisDados {
  envelopes: EnvelopeAnual[];
  updatedAt: string;
}
