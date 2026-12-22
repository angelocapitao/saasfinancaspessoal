import {
  Transaction,
  FinancialGoal,
  CategoryBudget,
  UserFinancialProfile,
  CurrencyCode,
  CurrencyConfig,
  PendingReceivable,
  DigitalAngeloService,
  JurosMovimento,
  MetaPoupancaRealDados,
  EnvelopesAnuaisDados,
} from '../types/finance';

export const CURRENCY_CONFIGS: Record<CurrencyCode, CurrencyConfig> = {
  EUR: { code: 'EUR', symbol: '€', position: 'after', label: 'Euro (€)' },
  USD: { code: 'USD', symbol: '$', position: 'before', label: 'Dólar Americano ($)' },
  GBP: { code: 'GBP', symbol: '£', position: 'before', label: 'Libra Esterlina (£)' },
  BRL: { code: 'BRL', symbol: 'R$', position: 'before', label: 'Real Brasileiro (R$)' },
};

export const formatCurrency = (amount: number, currency: CurrencyCode = 'EUR'): string => {
  const config = CURRENCY_CONFIGS[currency] || CURRENCY_CONFIGS.EUR;
  const formattedNumber = new Intl.NumberFormat('pt-PT', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount || 0);

  if (config.position === 'before') {
    return `${config.symbol} ${formattedNumber}`;
  }
  return `${formattedNumber} ${config.symbol}`;
};

export const STORAGE_KEYS = {
  PROFILE: 'sasfinancas_profile_v2_clean',
  TRANSACTIONS: 'sasfinancas_transactions_v2_clean',
  GOALS: 'sasfinancas_goals_v2_clean',
  BUDGETS: 'sasfinancas_budgets_v2_clean',
  RECEIVABLES: 'sasfinancas_receivables_v2',
  SERVICES: 'sasfinancas_da_services_v1',
  CONTA_REMUNERADA: 'sasfinancas_conta_remunerada_saldo',
  JUROS_MOVIMENTOS: 'sasfinancas_juros_movimentos_v1',
  META_POUPANCA_REAL: 'sasfinancas_meta_poupanca_real_dados_v1',
  ENVELOPES_ANUAIS: 'sasfinancas_envelopes_anuais_dados_v1',
  PRIVACY_MODE: 'sasfinancas_privacy_mode_v2',
};

// Initial Clean Profile with strictly ZERO values and Salvaguarda Target support
export const DEFAULT_PROFILE: UserFinancialProfile = {
  name: '',
  email: '',
  saldoPos: 0.0,
  saldoDigital: 0.0,
  saldoFisico: 0.0,
  includePhysicalInTotal: false, // Regra: Físico não soma ao total por defeito
  monthlyBudgetCeiling: 1200.0, // Teto mensal para o semáforo "Posso Comprar?"
  salvaguarda: 0.0,
  salvaguardaTarget: 0.0,
  salvaguardaActiveThisMonth: true,
  pausedMonths: [],
  monthlySavingsTarget: 0.0,
  currency: 'EUR',
  lastUpdated: new Date().toISOString(),
};

export const DEFAULT_TRANSACTIONS: Transaction[] = [];
export const DEFAULT_GOALS: FinancialGoal[] = [];
export const DEFAULT_BUDGETS: CategoryBudget[] = [];
export const DEFAULT_RECEIVABLES: PendingReceivable[] = [];

// Base DigitalAngelo Services (no video editing, strict base plans)
export const DEFAULT_SERVICES: DigitalAngeloService[] = [
  {
    id: 'da-svc-1',
    name: 'Websites Institucionais / Landing Pages',
    recommendedPrice: 650,
    description: 'Desenvolvimento web profissional, moderno, rápido e 100% responsivo para negócios.',
    effortLevel: 'normal',
    isCustom: false,
  },
  {
    id: 'da-svc-2',
    name: 'Flyers / Design Digital',
    recommendedPrice: 80,
    description: 'Design gráfico de alto impacto para cartazes, redes sociais, brochuras e eventos.',
    effortLevel: 'baixo',
    isCustom: false,
  },
];

export const loadUserProfile = (): UserFinancialProfile => {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.PROFILE);
    if (raw) {
      const parsed = JSON.parse(raw);
      const safeDigital = Number(parsed.saldoDigital ?? parsed.saldoPos ?? 0);
      return {
        ...DEFAULT_PROFILE,
        ...parsed,
        saldoPos: isNaN(safeDigital) ? 0 : safeDigital,
        saldoDigital: isNaN(safeDigital) ? 0 : safeDigital,
        saldoFisico: Number(parsed.saldoFisico ?? 0),
        includePhysicalInTotal: parsed.includePhysicalInTotal === true,
        monthlyBudgetCeiling: Number(parsed.monthlyBudgetCeiling ?? 1200),
        salvaguardaTarget: Number(parsed.salvaguardaTarget ?? parsed.salvaguarda_target ?? 0),
        salvaguardaActiveThisMonth: parsed.salvaguardaActiveThisMonth !== false,
        pausedMonths: Array.isArray(parsed.pausedMonths) ? parsed.pausedMonths : [],
      };
    }
  } catch (e) {
    console.error('Error loading profile', e);
  }
  return DEFAULT_PROFILE;
};

export const saveUserProfile = (profile: UserFinancialProfile) => {
  try {
    localStorage.setItem(STORAGE_KEYS.PROFILE, JSON.stringify(profile));
  } catch (e) {
    console.error('Error saving profile', e);
  }
};

export const loadTransactions = (): Transaction[] => {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.TRANSACTIONS);
    if (raw) return JSON.parse(raw);
  } catch (e) {
    console.error('Error loading transactions', e);
  }
  return DEFAULT_TRANSACTIONS;
};

export const saveTransactions = (transactions: Transaction[]) => {
  try {
    localStorage.setItem(STORAGE_KEYS.TRANSACTIONS, JSON.stringify(transactions));
  } catch (e) {
    console.error('Error saving transactions', e);
  }
};

export const loadGoals = (): FinancialGoal[] => {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.GOALS);
    if (raw) return JSON.parse(raw);
  } catch (e) {
    console.error('Error loading goals', e);
  }
  return DEFAULT_GOALS;
};

export const saveGoals = (goals: FinancialGoal[]) => {
  try {
    localStorage.setItem(STORAGE_KEYS.GOALS, JSON.stringify(goals));
  } catch (e) {
    console.error('Error saving goals', e);
  }
};

export const loadBudgets = (): CategoryBudget[] => {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.BUDGETS);
    if (raw) return JSON.parse(raw);
  } catch (e) {
    console.error('Error loading budgets', e);
  }
  return DEFAULT_BUDGETS;
};

export const saveBudgets = (budgets: CategoryBudget[]) => {
  try {
    localStorage.setItem(STORAGE_KEYS.BUDGETS, JSON.stringify(budgets));
  } catch (e) {
    console.error('Error saving budgets', e);
  }
};

export const loadPendingReceivables = (): PendingReceivable[] => {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.RECEIVABLES);
    if (raw) return JSON.parse(raw);
  } catch (e) {
    console.error('Error loading receivables', e);
  }
  return DEFAULT_RECEIVABLES;
};

export const savePendingReceivables = (receivables: PendingReceivable[]) => {
  try {
    localStorage.setItem(STORAGE_KEYS.RECEIVABLES, JSON.stringify(receivables));
  } catch (e) {
    console.error('Error saving receivables', e);
  }
};

export const DEFAULT_ENVELOPES_ANUAIS_DADOS: EnvelopesAnuaisDados = {
  envelopes: [],
  updatedAt: '',
};

export const loadEnvelopesAnuaisDados = (): EnvelopesAnuaisDados => {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.ENVELOPES_ANUAIS);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        envelopes: Array.isArray(parsed?.envelopes) ? parsed.envelopes : [],
        updatedAt: parsed?.updatedAt || '',
      };
    }
  } catch (e) {
    console.error('Error loading envelopes anuais dados', e);
  }
  return DEFAULT_ENVELOPES_ANUAIS_DADOS;
};

export const saveEnvelopesAnuaisDados = (dados: EnvelopesAnuaisDados) => {
  try {
    localStorage.setItem(STORAGE_KEYS.ENVELOPES_ANUAIS, JSON.stringify(dados));
  } catch (e) {
    console.error('Error saving envelopes anuais dados', e);
  }
};

export const loadDigitalAngeloServices = (): DigitalAngeloService[] => {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.SERVICES);
    if (raw) return JSON.parse(raw);
  } catch (e) {
    console.error('Error loading services', e);
  }
  return DEFAULT_SERVICES;
};

export const saveDigitalAngeloServices = (services: DigitalAngeloService[]) => {
  try {
    localStorage.setItem(STORAGE_KEYS.SERVICES, JSON.stringify(services));
  } catch (e) {
    console.error('Error saving services', e);
  }
};

export const loadContaRemuneradaSaldo = (): number => {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.CONTA_REMUNERADA);
    if (raw !== null) {
      const parsed = parseFloat(raw);
      return isNaN(parsed) ? 0 : Math.max(0, parsed);
    }
  } catch (e) {
    console.error('Error loading conta remunerada saldo', e);
  }
  return 0;
};

export const saveContaRemuneradaSaldo = (amount: number) => {
  try {
    localStorage.setItem(STORAGE_KEYS.CONTA_REMUNERADA, String(Math.max(0, amount || 0)));
  } catch (e) {
    console.error('Error saving conta remunerada saldo', e);
  }
};

export const loadJurosMovimentos = (): JurosMovimento[] => {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.JUROS_MOVIMENTOS);
    if (raw) {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    }
    // Migrate previous single saldo if user already entered one before movements existed
    const legacyRaw = localStorage.getItem(STORAGE_KEYS.CONTA_REMUNERADA);
    if (legacyRaw !== null) {
      const legacyNum = parseFloat(legacyRaw);
      if (!isNaN(legacyNum) && legacyNum > 0) {
        const migrated: JurosMovimento[] = [
          {
            id: `juros-init-${Date.now()}`,
            date: new Date().toISOString().split('T')[0],
            description: 'Saldo Inicial Depositado',
            type: 'deposito',
            amount: Math.round(legacyNum * 100) / 100,
            createdAt: new Date().toISOString(),
          },
        ];
        localStorage.setItem(STORAGE_KEYS.JUROS_MOVIMENTOS, JSON.stringify(migrated));
        return migrated;
      }
    }
  } catch (e) {
    console.error('Error loading juros movimentos', e);
  }
  return [];
};

export const saveJurosMovimentos = (movimentos: JurosMovimento[]) => {
  try {
    localStorage.setItem(STORAGE_KEYS.JUROS_MOVIMENTOS, JSON.stringify(movimentos));
  } catch (e) {
    console.error('Error saving juros movimentos', e);
  }
};

export const DEFAULT_META_POUPANCA_DADOS: MetaPoupancaRealDados = {
  metaDefinida: 0,
  registos: [],
  updatedAt: '',
};

export const loadMetaPoupancaRealDados = (): MetaPoupancaRealDados => {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.META_POUPANCA_REAL);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        metaDefinida: Math.max(0, Number(parsed?.metaDefinida) || 0),
        registos: Array.isArray(parsed?.registos) ? parsed.registos : [],
        updatedAt: parsed?.updatedAt || '',
      };
    }
  } catch (e) {
    console.error('Error loading meta poupanca real dados', e);
  }
  return DEFAULT_META_POUPANCA_DADOS;
};

export const saveMetaPoupancaRealDados = (dados: MetaPoupancaRealDados) => {
  try {
    localStorage.setItem(STORAGE_KEYS.META_POUPANCA_REAL, JSON.stringify(dados));
  } catch (e) {
    console.error('Error saving meta poupanca real dados', e);
  }
};

export const loadPrivacyMode = (): boolean => {
  try {
    return localStorage.getItem(STORAGE_KEYS.PRIVACY_MODE) === 'true';
  } catch {
    return false;
  }
};

export const savePrivacyMode = (enabled: boolean) => {
  try {
    localStorage.setItem(STORAGE_KEYS.PRIVACY_MODE, String(enabled));
  } catch (e) {
    console.error('Error saving privacy mode', e);
  }
};

export const clearLocalStorageData = () => {
  try {
    localStorage.removeItem(STORAGE_KEYS.PROFILE);
    localStorage.removeItem(STORAGE_KEYS.TRANSACTIONS);
    localStorage.removeItem(STORAGE_KEYS.GOALS);
    localStorage.removeItem(STORAGE_KEYS.BUDGETS);
    localStorage.removeItem(STORAGE_KEYS.RECEIVABLES);
    localStorage.removeItem(STORAGE_KEYS.SERVICES);
    localStorage.removeItem(STORAGE_KEYS.CONTA_REMUNERADA);
    localStorage.removeItem(STORAGE_KEYS.JUROS_MOVIMENTOS);
    localStorage.removeItem(STORAGE_KEYS.META_POUPANCA_REAL);
    localStorage.removeItem(STORAGE_KEYS.ENVELOPES_ANUAIS);
  } catch (e) {
    console.error('Error clearing storage', e);
  }
};

export const exportDataAsJSON = () => {
  const data = {
    profile: loadUserProfile(),
    transactions: loadTransactions(),
    goals: loadGoals(),
    budgets: loadBudgets(),
    receivables: loadPendingReceivables(),
    envelopesAnuaisDados: loadEnvelopesAnuaisDados(),
    services: loadDigitalAngeloServices(),
    contaRemuneradaSaldo: loadContaRemuneradaSaldo(),
    jurosMovimentos: loadJurosMovimentos(),
    metaPoupancaDados: loadMetaPoupancaRealDados(),
    exportedAt: new Date().toISOString(),
    version: '3.0-sasfinancas-completo',
  };

  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `sasfinancas-backup-${new Date().toISOString().split('T')[0]}.json`;
  a.click();
  URL.revokeObjectURL(url);
};

export const importDataFromJSON = (jsonString: string): boolean => {
  try {
    const data = JSON.parse(jsonString);
    if (!data || typeof data !== 'object' || Array.isArray(data)) return false;
    if (data.profile && typeof data.profile === 'object') saveUserProfile(data.profile);
    if (Array.isArray(data.transactions)) saveTransactions(data.transactions);
    if (Array.isArray(data.goals)) saveGoals(data.goals);
    if (Array.isArray(data.budgets)) saveBudgets(data.budgets);
    if (Array.isArray(data.receivables)) savePendingReceivables(data.receivables);
    if (data.envelopesAnuaisDados && typeof data.envelopesAnuaisDados === 'object') {
      saveEnvelopesAnuaisDados(data.envelopesAnuaisDados);
    }
    if (Array.isArray(data.services)) saveDigitalAngeloServices(data.services);
    if (data.contaRemuneradaSaldo !== undefined && !isNaN(Number(data.contaRemuneradaSaldo))) {
      saveContaRemuneradaSaldo(Number(data.contaRemuneradaSaldo));
    }
    if (Array.isArray(data.jurosMovimentos)) saveJurosMovimentos(data.jurosMovimentos);
    if (data.metaPoupancaDados && typeof data.metaPoupancaDados === 'object') {
      saveMetaPoupancaRealDados(data.metaPoupancaDados);
    }
    return true;
  } catch (e) {
    console.error('Import error', e);
    return false;
  }
};
