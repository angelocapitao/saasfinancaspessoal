import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useMemo,
  useCallback,
  useRef,
} from 'react';
import confetti from 'canvas-confetti';
import {
  Transaction,
  FinancialGoal,
  CategoryBudget,
  UserFinancialProfile,
  CurrencyCode,
  CloudConfigState,
  TransactionCategory,
  PendingReceivable,
  DigitalAngeloService,
  JurosMovimento,
  TAXA_JUROS_ANUAL,
  TAXA_JUROS_LABEL,
  DEFAULT_JUROS_DESCRIPTION,
  MetaPoupancaRegisto,
  MetaPoupancaRealDados,
  EnvelopeAnual,
  EnvelopesAnuaisDados,
} from '../types/finance';
import {
  DEFAULT_PROFILE,
  DEFAULT_META_POUPANCA_DADOS,
  DEFAULT_ENVELOPES_ANUAIS_DADOS,
  loadUserProfile,
  saveUserProfile,
  loadTransactions,
  saveTransactions,
  loadGoals,
  saveGoals,
  loadBudgets,
  saveBudgets,
  loadPendingReceivables,
  savePendingReceivables,
  loadDigitalAngeloServices,
  saveDigitalAngeloServices,
  loadContaRemuneradaSaldo,
  saveContaRemuneradaSaldo,
  loadJurosMovimentos,
  saveJurosMovimentos,
  loadMetaPoupancaRealDados,
  saveMetaPoupancaRealDados,
  loadEnvelopesAnuaisDados,
  saveEnvelopesAnuaisDados,
  loadPrivacyMode,
  savePrivacyMode,
  clearLocalStorageData,
} from '../lib/storage';
import {
  getPuter,
  signInWithPuter,
  signOutPuter,
  checkPuterConnection,
  saveUserDataToPuter,
  fetchRemoteUserData,
  getAnonymousUserId,
  saveReceiptToPuterFS,
  saveServicesToPuter,
  fetchServicesFromPuter,
  saveContaRemuneradaToPuter,
  fetchContaRemuneradaFromPuter,
  saveJurosMovimentosToPuter,
  fetchJurosMovimentosFromPuter,
  saveMetaPoupancaToPuter,
  fetchMetaPoupancaFromPuter,
  saveEnvelopesAnuaisToPuter,
  fetchEnvelopesAnuaisFromPuter,
} from '../lib/puterClient';

export interface FinanceContextType {
  profile: UserFinancialProfile;
  transactions: Transaction[];
  goals: FinancialGoal[];
  budgets: CategoryBudget[];
  pendingReceivables: PendingReceivable[];
  services: DigitalAngeloService[];
  privacyMode: boolean;
  cloudState: CloudConfigState;
  supabaseState: CloudConfigState; // Backward compatibility alias
  isAuthenticated: boolean;
  activeUserEmail: string | null;
  activeUserId: string | null;
  isHydrating: boolean;
  isSavingCloud: boolean;

  // Dual Balance Management (Digital vs Físico)
  saldoDigital: number;
  saldoFisico: number;
  includePhysicalInTotal: boolean;
  saldoPrincipal: number;

  // Derived Financial Metrics
  metaReal: number;
  salvaguardaTarget: number;
  salvaguardaRemaining: number;
  salvaguardaProgress: number;
  isSalvaguardaActiveThisMonth: boolean;
  totalIncomeMonth: number;
  totalExpenseMonth: number;
  netCashflowMonth: number;
  savingsRateMonth: number;
  reserveCoverageMonths: number;
  healthScore: {
    score: number;
    rating: 'Excelente' | 'Sólido' | 'Moderado' | 'Atenção';
    message: string;
  };

  // "Posso Comprar?" Traffic Light
  monthlyBudgetCeiling: number;
  budgetSpentPercentage: number;
  budgetRemaining: number;
  budgetTrafficLight: 'green' | 'yellow' | 'red';
  updateMonthlyBudgetCeiling: (ceiling: number) => void;

  // Conta Remunerada & Histórico de Juros (2,75% TANB)
  contaRemuneradaSaldo: number;
  jurosMovimentos: JurosMovimento[];
  jurosDia1Pending: boolean;
  syncJurosComDinheiroDigital: () => Promise<void>;
  updateContaRemuneradaSaldo: (amount: number) => Promise<void>;
  capitalizeInterestDia1: () => Promise<number>;
  addJurosMovimento: (mov: Omit<JurosMovimento, 'id' | 'createdAt'>) => Promise<JurosMovimento>;
  updateJurosMovimento: (mov: JurosMovimento) => Promise<void>;
  deleteJurosMovimento: (id: string) => Promise<void>;
  registerDia1InterestPayment: (date?: string) => Promise<JurosMovimento | null>;

  // Meta & Poupança Real (Isolado da Salvaguarda, apenas €)
  metaPoupancaDados: MetaPoupancaRealDados;
  updateMetaPoupancaTarget: (target: number) => Promise<void>;
  addMetaPoupancaRegisto: (reg: Omit<MetaPoupancaRegisto, 'id' | 'createdAt'>) => Promise<MetaPoupancaRegisto>;
  updateMetaPoupancaRegisto: (reg: MetaPoupancaRegisto) => Promise<void>;
  deleteMetaPoupancaRegisto: (id: string) => Promise<void>;

  // Envelopes de Planos Anuais (Duplo Bolso - sem percentagens)
  envelopesAnuaisDados: EnvelopesAnuaisDados;
  addEnvelopeAnual: (envelope: {
    name: string;
    annualPlanAmount: number;
    safetyReserveAmount: number;
    initialAccumulated?: number;
    notes?: string;
  }) => Promise<EnvelopeAnual>;
  updateEnvelopeAnual: (envelope: EnvelopeAnual) => Promise<void>;
  deleteEnvelopeAnual: (id: string) => Promise<void>;
  alocarValorEnvelopeAnual: (id: string, amount: number) => Promise<void>;
  pagarRenovarEnvelopeAnual: (id: string) => Promise<void>;

  // Actions
  updateSaldoPos: (amount: number) => void;
  updateSaldoDigital: (amount: number) => void;
  updateSaldoFisico: (amount: number) => void;
  toggleIncludePhysicalInTotal: (forceState?: boolean) => void;
  updateSalvaguarda: (amount: number) => void;
  updateSalvaguardaTarget: (target: number) => void;
  toggleSalvaguardaMonth: (active?: boolean) => void;
  quickAdjustBalance: (type: 'saldoPos' | 'salvaguarda' | 'saldoFisico', delta: number) => void;
  transferBetweenBalances: (
    from: 'saldoPos' | 'salvaguarda' | 'saldoFisico',
    to: 'saldoPos' | 'salvaguarda' | 'saldoFisico',
    amount: number
  ) => void;

  addTransaction: (tx: Omit<Transaction, 'id' | 'createdAt'>) => Promise<Transaction>;
  updateTransaction: (tx: Transaction) => Promise<void>;
  deleteTransaction: (id: string) => Promise<void>;

  addGoal: (goal: Omit<FinancialGoal, 'id'>) => void;
  updateGoal: (goal: FinancialGoal) => void;
  deleteGoal: (id: string) => void;
  contributeToGoal: (
    goalId: string,
    amount: number,
    deductFrom: 'saldoPos' | 'salvaguarda' | 'none'
  ) => void;

  // DigitalAngelo Services
  addService: (service: Omit<DigitalAngeloService, 'id'>) => void;
  updateService: (service: DigitalAngeloService) => void;
  deleteService: (id: string) => void;

  updateBudget: (category: TransactionCategory, limit: number) => void;
  deleteBudget: (category: TransactionCategory) => void;

  // Freelancer Proposals & Receipts
  addPendingReceivable: (receivable: Omit<PendingReceivable, 'id' | 'createdAt'>) => void;
  updatePendingReceivable: (receivable: PendingReceivable) => void;
  deletePendingReceivable: (id: string) => void;
  markReceivablePaidWithReceipt: (
    id: string,
    receiptData: { fileName: string; filePath?: string; dataUrl?: string }
  ) => Promise<void>;

  togglePrivacyMode: () => void;
  updateCurrency: (currency: CurrencyCode) => void;
  updateProfile: (data: Partial<UserFinancialProfile>) => void;
  checkCloudAuth: () => Promise<void>;
  checkSupabase: () => Promise<void>;
  loginWithPuter: (authenticatedUser?: any) => Promise<any>;
  syncWithCloud: () => Promise<{ success: boolean; message: string }>;
  syncWithSupabase: () => Promise<{ success: boolean; message: string }>;
  logout: () => Promise<void>;
  resetToCleanState: () => void;
}

const FinanceContext = createContext<FinanceContextType | undefined>(undefined);

export const FinanceProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [profile, setProfile] = useState<UserFinancialProfile>(loadUserProfile);
  const [transactions, setTransactions] = useState<Transaction[]>(loadTransactions);
  const [goals, setGoals] = useState<FinancialGoal[]>(loadGoals);
  const [budgets, setBudgets] = useState<CategoryBudget[]>(loadBudgets);
  const [pendingReceivables, setPendingReceivables] = useState<PendingReceivable[]>(loadPendingReceivables);
  const [services, setServices] = useState<DigitalAngeloService[]>(loadDigitalAngeloServices);
  const [contaRemuneradaSaldo, setContaRemuneradaSaldo] = useState<number>(loadContaRemuneradaSaldo);
  const [jurosMovimentos, setJurosMovimentos] = useState<JurosMovimento[]>(loadJurosMovimentos);
  const [metaPoupancaDados, setMetaPoupancaDados] = useState<MetaPoupancaRealDados>(loadMetaPoupancaRealDados);
  const [envelopesAnuaisDados, setEnvelopesAnuaisDados] = useState<EnvelopesAnuaisDados>(loadEnvelopesAnuaisDados);
  const [privacyMode, setPrivacyModeState] = useState<boolean>(loadPrivacyMode);
  const [isHydrating, setIsHydrating] = useState<boolean>(true);
  const [isSavingCloud, setIsSavingCloud] = useState<boolean>(false);

  const [cloudState, setCloudState] = useState<CloudConfigState>({
    provider: 'puter',
    isConnected: false,
    isConfigured: true,
    syncError: undefined,
  });

  const [activeUserEmail, setActiveUserEmail] = useState<string | null>(null);
  const [activeUserId, setActiveUserId] = useState<string | null>(null);

  // Debounce and race-condition prevention refs
  const syncDebounceTimerRef = useRef<NodeJS.Timeout | null>(null);
  const lastLocalEditTimestampRef = useRef<number>(0);
  const isSyncingJurosRef = useRef<boolean>(false);

  // Latest state ref for reliable sync payload
  const latestStateRef = useRef({
    profile,
    transactions,
    goals,
    budgets,
    pendingReceivables,
    services,
    contaRemuneradaSaldo,
    jurosMovimentos,
    metaPoupancaDados,
    envelopesAnuaisDados,
    activeUserId,
  });

  useEffect(() => {
    latestStateRef.current = {
      profile,
      transactions,
      goals,
      budgets,
      pendingReceivables,
      services,
      contaRemuneradaSaldo,
      jurosMovimentos,
      metaPoupancaDados,
      envelopesAnuaisDados,
      activeUserId,
    };
  }, [profile, transactions, goals, budgets, pendingReceivables, services, contaRemuneradaSaldo, jurosMovimentos, metaPoupancaDados, envelopesAnuaisDados, activeUserId]);

  // Direct and Immediate Upsert to Puter KV Store
  const executeDirectCloudUpsert = useCallback(
    async (
      targetProfile: UserFinancialProfile,
      targetTxs: Transaction[],
      targetGoals: FinancialGoal[],
      targetBudgets: CategoryBudget[]
    ) => {
      try {
        setIsSavingCloud(true);
        const userId = targetProfile.userId || activeUserId || getAnonymousUserId();
        await saveUserDataToPuter(userId, targetProfile, targetTxs, targetGoals, targetBudgets);
      } catch (err) {
        console.warn('Direct Puter cloud upsert note:', err);
      } finally {
        setIsSavingCloud(false);
      }
    },
    [activeUserId]
  );

  // Debounced cloud persistence helper
  const scheduleCloudPersist = useCallback(
    (
      newProfile?: UserFinancialProfile,
      newTxs?: Transaction[],
      newGoals?: FinancialGoal[],
      newBudgets?: CategoryBudget[]
    ) => {
      if (syncDebounceTimerRef.current) {
        clearTimeout(syncDebounceTimerRef.current);
      }

      const p = newProfile || latestStateRef.current.profile;
      const t = newTxs || latestStateRef.current.transactions;
      const g = newGoals || latestStateRef.current.goals;
      const b = newBudgets || latestStateRef.current.budgets;

      syncDebounceTimerRef.current = setTimeout(() => {
        executeDirectCloudUpsert(p, t, g, b);
      }, 300);
    },
    [executeDirectCloudUpsert]
  );

  useEffect(() => {
    return () => {
      if (syncDebounceTimerRef.current) {
        clearTimeout(syncDebounceTimerRef.current);
      }
    };
  }, []);

  // Synchronous local persistence
  useEffect(() => {
    saveUserProfile(profile);
  }, [profile]);

  useEffect(() => {
    saveTransactions(transactions);
  }, [transactions]);

  useEffect(() => {
    saveGoals(goals);
  }, [goals]);

  useEffect(() => {
    saveBudgets(budgets);
  }, [budgets]);

  useEffect(() => {
    savePendingReceivables(pendingReceivables);
  }, [pendingReceivables]);

  useEffect(() => {
    saveDigitalAngeloServices(services);
  }, [services]);

  useEffect(() => {
    saveContaRemuneradaSaldo(contaRemuneradaSaldo);
  }, [contaRemuneradaSaldo]);

  useEffect(() => {
    savePrivacyMode(privacyMode);
  }, [privacyMode]);

  const buildLinkedJuroTransaction = useCallback((mov: JurosMovimento): Transaction => {
    return {
      id: `tx-juro-${mov.id}`,
      linkedJuroId: mov.id,
      description: mov.description?.trim() || DEFAULT_JUROS_DESCRIPTION,
      amount: Math.max(0, Math.round((Number(mov.amount) || 0) * 100) / 100),
      type: 'income',
      category: 'Juros & Rendimentos',
      paymentMethod: 'Transferência Bancária',
      date: mov.date || new Date().toISOString().split('T')[0],
      notes: `Sincronizado automaticamente da aba Juros (${TAXA_JUROS_LABEL})`,
      createdAt: mov.createdAt || new Date().toISOString(),
      accountSource: 'digital',
      fundOrigin: 'Dinheiro Digital',
      tags: [`Juros ${TAXA_JUROS_LABEL}`, 'Banco'],
    };
  }, []);

  // Sincronização idempotente e retroativa: todos os "Juro Real Recebido" em juros_movimentos
  // passam a existir como Receita em "Dinheiro Digital" sem nunca duplicar registos
  const runJurosDigitalSync = useCallback(
    async (
      sourceJuros?: JurosMovimento[],
      sourceTxs?: Transaction[],
      sourceProfile?: UserFinancialProfile,
      sourceGoals?: FinancialGoal[],
      sourceBudgets?: CategoryBudget[]
    ) => {
      if (isSyncingJurosRef.current) return;
      isSyncingJurosRef.current = true;
      try {
        const jurosList = sourceJuros ?? latestStateRef.current.jurosMovimentos;
        const txList = sourceTxs ?? latestStateRef.current.transactions;
        const currentProfile = sourceProfile ?? latestStateRef.current.profile;
        const currentGoals = sourceGoals ?? latestStateRef.current.goals;
        const currentBudgets = sourceBudgets ?? latestStateRef.current.budgets;

        const existingLinkedIds = new Set(
          txList.map((t) => t.linkedJuroId).filter((id): id is string => Boolean(id))
        );
        const existingTxIds = new Set(txList.map((t) => t.id));

        const missingTxs: Transaction[] = [];
        let addedDigitalAmount = 0;

        for (let i = 0; i < jurosList.length; i++) {
          const mov = jurosList[i];
          const val = Math.round((Number(mov.amount) || 0) * 100) / 100;
          if (mov.type !== 'juro_dia_1' || val <= 0) continue;
          if (existingLinkedIds.has(mov.id) || existingTxIds.has(`tx-juro-${mov.id}`)) continue;

          missingTxs.push(buildLinkedJuroTransaction({ ...mov, amount: val }));
          addedDigitalAmount += val;
          existingLinkedIds.add(mov.id);
        }

        if (missingTxs.length === 0) return;

        const nextTxs = [...missingTxs, ...txList];
        const nextDigital = Math.round(((currentProfile.saldoPos || 0) + addedDigitalAmount) * 100) / 100;
        const nextProfile: UserFinancialProfile = {
          ...currentProfile,
          saldoPos: nextDigital,
          saldoDigital: nextDigital,
          lastUpdated: new Date().toISOString(),
        };

        setTransactions(nextTxs);
        setProfile(nextProfile);
        saveTransactions(nextTxs);
        saveUserProfile(nextProfile);

        await executeDirectCloudUpsert(nextProfile, nextTxs, currentGoals, currentBudgets);
      } catch (err) {
        console.warn('Juros -> Dinheiro Digital sync note:', err);
      } finally {
        isSyncingJurosRef.current = false;
      }
    },
    [buildLinkedJuroTransaction, executeDirectCloudUpsert]
  );

  const syncJurosComDinheiroDigital = useCallback(async () => {
    await runJurosDigitalSync();
  }, [runJurosDigitalSync]);

  // Check Puter.js connection and user auth session
  const checkCloudAuth = useCallback(async () => {
    setIsHydrating(true);
    try {
      const p = getPuter();
      const result = await checkPuterConnection();

      if (p && p.auth?.isSignedIn?.()) {
        const user = await p.auth.getUser();
        const identifier = user?.email || user?.username || 'Utilizador Puter';
        setActiveUserEmail(identifier);
        setActiveUserId(user?.username || user?.email || getAnonymousUserId());

        let resolvedProfile: UserFinancialProfile = {
          ...latestStateRef.current.profile,
          email: user?.email || latestStateRef.current.profile.email,
          userId: user?.username || user?.email || latestStateRef.current.profile.userId,
        };
        let resolvedTxs: Transaction[] = latestStateRef.current.transactions;
        let resolvedGoals: FinancialGoal[] = latestStateRef.current.goals;
        let resolvedBudgets: CategoryBudget[] = latestStateRef.current.budgets;
        let resolvedJuros: JurosMovimento[] = latestStateRef.current.jurosMovimentos;

        setProfile(resolvedProfile);

        const timeSinceLastEdit = Date.now() - lastLocalEditTimestampRef.current;
        if (timeSinceLastEdit > 8000) {
          const remoteData = await fetchRemoteUserData();
          if (remoteData) {
            const nextPos = remoteData.saldo_pos !== undefined ? Number(remoteData.saldo_pos) : resolvedProfile.saldoPos;
            const nextSal =
              remoteData.valor_acumulado !== undefined
                ? Number(remoteData.valor_acumulado)
                : remoteData.salvaguarda !== undefined
                ? Number(remoteData.salvaguarda)
                : resolvedProfile.salvaguarda;
            const nextTarget =
              remoteData.meta_salvaguarda !== undefined
                ? Number(remoteData.meta_salvaguarda)
                : remoteData.salvaguarda_target !== undefined
                ? Number(remoteData.salvaguarda_target)
                : resolvedProfile.salvaguardaTarget;
            const nextActive =
              remoteData.ativo_no_mes !== undefined
                ? remoteData.ativo_no_mes
                : remoteData.salvaguarda_active_this_month !== undefined
                ? remoteData.salvaguarda_active_this_month
                : resolvedProfile.salvaguardaActiveThisMonth;

            resolvedProfile = {
              ...resolvedProfile,
              saldoPos: isNaN(nextPos) ? resolvedProfile.saldoPos : nextPos,
              saldoDigital: isNaN(nextPos) ? resolvedProfile.saldoPos : nextPos,
              saldoFisico:
                remoteData.saldo_fisico !== undefined
                  ? Number(remoteData.saldo_fisico)
                  : resolvedProfile.saldoFisico || 0,
              includePhysicalInTotal:
                remoteData.include_physical_in_total !== undefined
                  ? remoteData.include_physical_in_total
                  : resolvedProfile.includePhysicalInTotal || false,
              monthlyBudgetCeiling:
                remoteData.monthly_budget_ceiling !== undefined
                  ? Number(remoteData.monthly_budget_ceiling)
                  : resolvedProfile.monthlyBudgetCeiling || 1200,
              salvaguarda: isNaN(nextSal) ? resolvedProfile.salvaguarda : nextSal,
              salvaguardaTarget: isNaN(nextTarget) ? resolvedProfile.salvaguardaTarget : nextTarget,
              salvaguardaActiveThisMonth: nextActive !== false,
              monthlySavingsTarget:
                Number(remoteData.monthly_savings_target) || resolvedProfile.monthlySavingsTarget,
              currency: (remoteData.currency as CurrencyCode) || resolvedProfile.currency,
              email: user?.email || resolvedProfile.email,
              userId: user?.username || user?.email || resolvedProfile.userId,
              lastUpdated: new Date().toISOString(),
            };
            setProfile(resolvedProfile);

            if (Array.isArray(remoteData.transactions) && remoteData.transactions.length > 0) {
              resolvedTxs = remoteData.transactions;
              setTransactions(resolvedTxs);
            }
            if (Array.isArray(remoteData.goals) && remoteData.goals.length > 0) {
              resolvedGoals = remoteData.goals;
              setGoals(resolvedGoals);
            }
            if (Array.isArray(remoteData.budgets) && remoteData.budgets.length > 0) {
              resolvedBudgets = remoteData.budgets;
              setBudgets(resolvedBudgets);
            }
          }

          // Also load custom services, conta remunerada, juros, meta poupanca and envelopes anuais from Puter KV
          const remoteServices = await fetchServicesFromPuter();
          if (Array.isArray(remoteServices) && remoteServices.length > 0) {
            setServices(remoteServices);
          }
          const remoteRemunerada = await fetchContaRemuneradaFromPuter();
          if (remoteRemunerada !== null) {
            setContaRemuneradaSaldo(remoteRemunerada);
            saveContaRemuneradaSaldo(remoteRemunerada);
          }
          const remoteJurosMovimentos = await fetchJurosMovimentosFromPuter();
          if (Array.isArray(remoteJurosMovimentos)) {
            resolvedJuros = remoteJurosMovimentos;
            setJurosMovimentos(remoteJurosMovimentos);
            saveJurosMovimentos(remoteJurosMovimentos);
            const totalCapital = remoteJurosMovimentos.reduce((acc, m) => acc + (Number(m.amount) || 0), 0);
            setContaRemuneradaSaldo(Math.round(totalCapital * 100) / 100);
            saveContaRemuneradaSaldo(Math.round(totalCapital * 100) / 100);
          } else if (remoteRemunerada !== null && remoteRemunerada > 0 && latestStateRef.current.jurosMovimentos.length === 0) {
            const migrated: JurosMovimento[] = [
              {
                id: `juros-init-${Date.now()}`,
                date: new Date().toISOString().split('T')[0],
                description: 'Saldo Inicial Depositado',
                type: 'deposito',
                amount: Math.round(remoteRemunerada * 100) / 100,
                createdAt: new Date().toISOString(),
              },
            ];
            resolvedJuros = migrated;
            setJurosMovimentos(migrated);
            saveJurosMovimentos(migrated);
            await saveJurosMovimentosToPuter(migrated);
          }
          const remoteMetaPoupanca = await fetchMetaPoupancaFromPuter();
          if (remoteMetaPoupanca) {
            setMetaPoupancaDados(remoteMetaPoupanca);
            saveMetaPoupancaRealDados(remoteMetaPoupanca);
          }
          const remoteEnvelopesAnuais = await fetchEnvelopesAnuaisFromPuter();
          if (remoteEnvelopesAnuais) {
            setEnvelopesAnuaisDados(remoteEnvelopesAnuais);
            saveEnvelopesAnuaisDados(remoteEnvelopesAnuais);
          }

          // Sincronização retroativa idempotente: Juros Reais -> Dinheiro Digital
          await runJurosDigitalSync(
            resolvedJuros,
            resolvedTxs,
            resolvedProfile,
            resolvedGoals,
            resolvedBudgets
          );
        }
      } else {
        setActiveUserEmail(null);
        setActiveUserId(null);
        // Modo local/convidado: sincroniza também juros antigos ainda não ligados ao Dinheiro Digital
        await runJurosDigitalSync();
      }

      setCloudState({
        provider: 'puter',
        isConnected: result.connected,
        isConfigured: true,
        userEmail: result.userEmail,
        userId: result.userId,
        username: result.username,
        syncError: result.connected ? undefined : undefined,
      });
    } catch (err: any) {
      setCloudState({
        provider: 'puter',
        isConnected: false,
        isConfigured: false,
        syncError: err.message,
      });
      await runJurosDigitalSync();
    } finally {
      setIsHydrating(false);
    }
  }, [runJurosDigitalSync]);

  useEffect(() => {
    checkCloudAuth();
  }, [checkCloudAuth]);

  const loginWithPuter = useCallback(async (authenticatedUser?: any) => {
    const user = authenticatedUser ?? (await signInWithPuter());
    if (user) {
      const identifier = user.email || user.username || 'Utilizador Puter';
      setActiveUserEmail(identifier);
      setActiveUserId(user.username || user.email || getAnonymousUserId());
      await checkCloudAuth();
    }
    return user;
  }, [checkCloudAuth]);

  // Dual Cash balance calculations
  const saldoDigital = profile.saldoDigital !== undefined ? profile.saldoDigital : profile.saldoPos;
  const saldoFisico = profile.saldoFisico || 0;
  const includePhysicalInTotal = profile.includePhysicalInTotal === true;

  const saldoPrincipal = useMemo(() => {
    return includePhysicalInTotal ? saldoDigital + saldoFisico : saldoDigital;
  }, [includePhysicalInTotal, saldoDigital, saldoFisico]);

  const metaReal = useMemo(() => {
    return saldoPrincipal + (profile.salvaguarda || 0);
  }, [saldoPrincipal, profile.salvaguarda]);

  const salvaguardaTarget = profile.salvaguardaTarget || 0;
  const salvaguardaRemaining = useMemo(() => {
    if (salvaguardaTarget <= 0) return 0;
    return Math.max(0, salvaguardaTarget - (profile.salvaguarda || 0));
  }, [salvaguardaTarget, profile.salvaguarda]);

  const salvaguardaProgress = useMemo(() => {
    if (salvaguardaTarget <= 0) return 0;
    return Math.min(100, Math.round(((profile.salvaguarda || 0) / salvaguardaTarget) * 100));
  }, [salvaguardaTarget, profile.salvaguarda]);

  const isSalvaguardaActiveThisMonth = profile.salvaguardaActiveThisMonth !== false;

  // Monthly stats calculations
  const { totalIncomeMonth, totalExpenseMonth, netCashflowMonth, savingsRateMonth } = useMemo(() => {
    let income = 0;
    let expense = 0;

    for (let i = 0; i < transactions.length; i++) {
      const tx = transactions[i];
      if (tx.type === 'income') {
        // "Fonte de Rendimento Mensal" contabiliza no orçamento/rendimento mensal;
        // entradas diretas ("Dinheiro Digital" / "Dinheiro Guardado (Físico)") somam apenas aos respetivos saldos.
        const isMonthlyBudgetIncome =
          tx.fundOrigin === 'Fonte de Rendimento Mensal' ||
          (!tx.fundOrigin && tx.category !== 'Dinheiro Digital' && tx.category !== 'Dinheiro Guardado (Físico)' && tx.category !== 'Dinheiro guardado');
        if (isMonthlyBudgetIncome) {
          income += tx.amount;
        }
      } else {
        expense += tx.amount;
      }
    }

    const net = income - expense;
    const rate = income > 0 ? Math.max(0, Math.min(100, Math.round((net / income) * 100))) : 0;

    return {
      totalIncomeMonth: income,
      totalExpenseMonth: expense,
      netCashflowMonth: net,
      savingsRateMonth: rate,
    };
  }, [transactions]);

  // "Posso Comprar?" Traffic Light
  const monthlyBudgetCeiling = profile.monthlyBudgetCeiling || 1200;

  const budgetSpentPercentage = useMemo(() => {
    if (monthlyBudgetCeiling <= 0) return 0;
    return Math.round((totalExpenseMonth / monthlyBudgetCeiling) * 100);
  }, [totalExpenseMonth, monthlyBudgetCeiling]);

  const budgetRemaining = useMemo(() => {
    return Math.round((monthlyBudgetCeiling - totalExpenseMonth) * 100) / 100;
  }, [monthlyBudgetCeiling, totalExpenseMonth]);

  const budgetTrafficLight = useMemo<'green' | 'yellow' | 'red'>(() => {
    if (budgetSpentPercentage < 70) return 'green';
    if (budgetSpentPercentage < 100) return 'yellow';
    return 'red';
  }, [budgetSpentPercentage]);

  const reserveCoverageMonths = useMemo(() => {
    if (totalExpenseMonth <= 0) return 12;
    return Math.round(((profile.salvaguarda || 0) / totalExpenseMonth) * 10) / 10;
  }, [profile.salvaguarda, totalExpenseMonth]);

  const healthScore = useMemo(() => {
    let score = 50;
    if (reserveCoverageMonths >= 6) score += 25;
    else if (reserveCoverageMonths >= 3) score += 15;
    else if (reserveCoverageMonths >= 1) score += 8;

    if (savingsRateMonth >= 30) score += 25;
    else if (savingsRateMonth >= 20) score += 18;
    else if (savingsRateMonth >= 10) score += 10;
    else if (savingsRateMonth > 0) score += 5;
    else score -= 15;

    score = Math.max(10, Math.min(100, score));

    let rating: 'Excelente' | 'Sólido' | 'Moderado' | 'Atenção' = 'Moderado';
    let message = 'Finanças em equilíbrio.';

    if (score >= 85) {
      rating = 'Excelente';
      message = 'Excelente saúde financeira! Reserva sólida e boa taxa de poupança.';
    } else if (score >= 70) {
      rating = 'Sólido';
      message = 'Estrutura sólida. Continua a reforçar a tua salvaguarda.';
    } else if (score >= 50) {
      rating = 'Moderado';
      message = 'Equilibrado. Foca em reduzir custos e criar reserva de emergência.';
    } else {
      rating = 'Atenção';
      message = 'Atenção às despesas mensais e à ausência de reserva de salvaguarda.';
    }

    return { score, rating, message };
  }, [reserveCoverageMonths, savingsRateMonth]);

  // ----------------------------------------------------
  // DUAL BALANCE & STATE UPDATERS (OPTIMISTIC UI)
  // ----------------------------------------------------
  const updateSaldoPos = useCallback(
    (amount: number) => {
      lastLocalEditTimestampRef.current = Date.now();
      const val = Math.max(0, Math.round(amount * 100) / 100);

      const nextProfile: UserFinancialProfile = {
        ...latestStateRef.current.profile,
        saldoPos: val,
        saldoDigital: val,
        lastUpdated: new Date().toISOString(),
      };

      setProfile(nextProfile);
      saveUserProfile(nextProfile);
      scheduleCloudPersist(nextProfile);
    },
    [scheduleCloudPersist]
  );

  const updateSaldoDigital = updateSaldoPos;

  const updateSaldoFisico = useCallback(
    (amount: number) => {
      lastLocalEditTimestampRef.current = Date.now();
      const val = Math.max(0, Math.round(amount * 100) / 100);

      const nextProfile: UserFinancialProfile = {
        ...latestStateRef.current.profile,
        saldoFisico: val,
        lastUpdated: new Date().toISOString(),
      };

      setProfile(nextProfile);
      saveUserProfile(nextProfile);
      scheduleCloudPersist(nextProfile);
    },
    [scheduleCloudPersist]
  );

  const toggleIncludePhysicalInTotal = useCallback(
    (forceState?: boolean) => {
      lastLocalEditTimestampRef.current = Date.now();
      const current = latestStateRef.current.profile.includePhysicalInTotal === true;
      const nextState = forceState !== undefined ? forceState : !current;

      const nextProfile: UserFinancialProfile = {
        ...latestStateRef.current.profile,
        includePhysicalInTotal: nextState,
        lastUpdated: new Date().toISOString(),
      };

      setProfile(nextProfile);
      saveUserProfile(nextProfile);
      scheduleCloudPersist(nextProfile);
    },
    [scheduleCloudPersist]
  );

  const updateMonthlyBudgetCeiling = useCallback(
    (ceiling: number) => {
      lastLocalEditTimestampRef.current = Date.now();
      const val = Math.max(10, Math.round(ceiling * 100) / 100);

      const nextProfile: UserFinancialProfile = {
        ...latestStateRef.current.profile,
        monthlyBudgetCeiling: val,
        lastUpdated: new Date().toISOString(),
      };

      setProfile(nextProfile);
      saveUserProfile(nextProfile);
      scheduleCloudPersist(nextProfile);
    },
    [scheduleCloudPersist]
  );

  const updateSalvaguarda = useCallback(
    (amount: number) => {
      lastLocalEditTimestampRef.current = Date.now();
      const val = Math.max(0, Math.round(amount * 100) / 100);
      const currentProfile = latestStateRef.current.profile;

      const wasBelow = (currentProfile.salvaguarda || 0) < (currentProfile.salvaguardaTarget || 0);
      const isNowTargetReached = currentProfile.salvaguardaTarget > 0 && val >= currentProfile.salvaguardaTarget;

      if (wasBelow && isNowTargetReached) {
        try {
          confetti({
            particleCount: 100,
            spread: 70,
            origin: { y: 0.6 },
            colors: ['#00f2fe', '#38bdf8', '#3b82f6', '#10b981', '#ffffff'],
          });
        } catch {}
      }

      const nextProfile: UserFinancialProfile = {
        ...currentProfile,
        salvaguarda: val,
        lastUpdated: new Date().toISOString(),
      };

      setProfile(nextProfile);
      saveUserProfile(nextProfile);
      scheduleCloudPersist(nextProfile);
    },
    [scheduleCloudPersist]
  );

  const updateSalvaguardaTarget = useCallback(
    (target: number) => {
      lastLocalEditTimestampRef.current = Date.now();
      const val = Math.max(0, Math.round(target * 100) / 100);
      const currentProfile = latestStateRef.current.profile;

      const nextProfile: UserFinancialProfile = {
        ...currentProfile,
        salvaguardaTarget: val,
        lastUpdated: new Date().toISOString(),
      };

      setProfile(nextProfile);
      saveUserProfile(nextProfile);
      scheduleCloudPersist(nextProfile);
    },
    [scheduleCloudPersist]
  );

  const toggleSalvaguardaMonth = useCallback(
    (active?: boolean) => {
      lastLocalEditTimestampRef.current = Date.now();
      const currentProfile = latestStateRef.current.profile;
      const nextActive = active !== undefined ? active : !currentProfile.salvaguardaActiveThisMonth;

      const nextProfile: UserFinancialProfile = {
        ...currentProfile,
        salvaguardaActiveThisMonth: nextActive,
        lastUpdated: new Date().toISOString(),
      };

      setProfile(nextProfile);
      saveUserProfile(nextProfile);
      scheduleCloudPersist(nextProfile);
    },
    [scheduleCloudPersist]
  );

  const quickAdjustBalance = useCallback(
    (type: 'saldoPos' | 'salvaguarda' | 'saldoFisico', delta: number) => {
      lastLocalEditTimestampRef.current = Date.now();
      const currentProfile = latestStateRef.current.profile;
      const currentVal =
        type === 'saldoPos'
          ? currentProfile.saldoPos || 0
          : type === 'salvaguarda'
          ? currentProfile.salvaguarda || 0
          : currentProfile.saldoFisico || 0;

      const next = Math.max(0, Math.round((currentVal + delta) * 100) / 100);

      const nextProfile: UserFinancialProfile = {
        ...currentProfile,
        [type]: next,
        ...(type === 'saldoPos' ? { saldoDigital: next } : {}),
        lastUpdated: new Date().toISOString(),
      };

      setProfile(nextProfile);
      saveUserProfile(nextProfile);
      scheduleCloudPersist(nextProfile);
    },
    [scheduleCloudPersist]
  );

  const transferBetweenBalances = useCallback(
    (
      from: 'saldoPos' | 'salvaguarda' | 'saldoFisico',
      to: 'saldoPos' | 'salvaguarda' | 'saldoFisico',
      amount: number
    ) => {
      if (amount <= 0 || from === to) return;
      lastLocalEditTimestampRef.current = Date.now();
      const currentProfile = latestStateRef.current.profile;

      const getVal = (source: 'saldoPos' | 'salvaguarda' | 'saldoFisico') => {
        if (source === 'saldoPos') return currentProfile.saldoPos || 0;
        if (source === 'salvaguarda') return currentProfile.salvaguarda || 0;
        return currentProfile.saldoFisico || 0;
      };

      const available = getVal(from);
      const transferAmount = Math.min(available, amount);

      const fromVal = Math.max(0, available - transferAmount);
      const toVal = getVal(to) + transferAmount;

      const nextProfile: UserFinancialProfile = {
        ...currentProfile,
        [from]: fromVal,
        [to]: toVal,
        ...(from === 'saldoPos' || to === 'saldoPos' ? { saldoDigital: to === 'saldoPos' ? toVal : fromVal } : {}),
        lastUpdated: new Date().toISOString(),
      };

      setProfile(nextProfile);
      saveUserProfile(nextProfile);
      scheduleCloudPersist(nextProfile);
    },
    [scheduleCloudPersist]
  );

  // ----------------------------------------------------
  // CONTA REMUNERADA & HISTÓRICO DE JUROS (2,75% TANB) - PUTER KV ('juros_movimentos')
  // ----------------------------------------------------
  const jurosDia1Pending = useMemo(() => {
    const capitalTotal = Math.round(
      jurosMovimentos.reduce((acc, m) => acc + (Number(m.amount) || 0), 0) * 100
    ) / 100;
    if (capitalTotal <= 0) return false;
    const now = new Date();
    if (now.getDate() < 1) return false;
    const currentYearMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    const hasCurrentMonthInterest = jurosMovimentos.some(
      (m) =>
        m.type === 'juro_dia_1' &&
        typeof m.date === 'string' &&
        m.date.startsWith(currentYearMonth)
    );
    return !hasCurrentMonthInterest;
  }, [jurosMovimentos]);

  const persistJurosMovimentos = useCallback(async (nextList: JurosMovimento[]) => {
    lastLocalEditTimestampRef.current = Date.now();
    const totalCapital = Math.max(
      0,
      Math.round(nextList.reduce((acc, item) => acc + (Number(item.amount) || 0), 0) * 100) / 100
    );
    setJurosMovimentos(nextList);
    saveJurosMovimentos(nextList);
    setContaRemuneradaSaldo(totalCapital);
    saveContaRemuneradaSaldo(totalCapital);
    await Promise.all([
      saveJurosMovimentosToPuter(nextList),
      saveContaRemuneradaToPuter(totalCapital),
    ]);
  }, []);

  const updateContaRemuneradaSaldo = useCallback(async (amount: number) => {
    lastLocalEditTimestampRef.current = Date.now();
    const val = Math.max(0, Math.round((Number(amount) || 0) * 100) / 100);
    setContaRemuneradaSaldo(val);
    saveContaRemuneradaSaldo(val);
    await saveContaRemuneradaToPuter(val);
  }, []);

  const capitalizeInterestDia1 = useCallback(async (): Promise<number> => {
    lastLocalEditTimestampRef.current = Date.now();
    const current = latestStateRef.current.contaRemuneradaSaldo || 0;
    const monthlyInterest = current * (TAXA_JUROS_ANUAL / 12);
    const nextTotal = Math.round((current + monthlyInterest) * 100) / 100;
    setContaRemuneradaSaldo(nextTotal);
    saveContaRemuneradaSaldo(nextTotal);
    await saveContaRemuneradaToPuter(nextTotal);
    return nextTotal;
  }, []);

  const addJurosMovimento = useCallback(
    async (mov: Omit<JurosMovimento, 'id' | 'createdAt'>): Promise<JurosMovimento> => {
      const roundedAmount = Math.max(0, Math.round((Number(mov.amount) || 0) * 100) / 100);
      const newMov: JurosMovimento = {
        ...mov,
        amount: roundedAmount,
        description:
          mov.description.trim() ||
          (mov.type === 'juro_dia_1' ? DEFAULT_JUROS_DESCRIPTION : 'Depósito / Tranche'),
        id: `juros-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        createdAt: new Date().toISOString(),
      };
      const nextList = [newMov, ...latestStateRef.current.jurosMovimentos];
      await persistJurosMovimentos(nextList);

      // Apenas "Juro Real Recebido" (juro_dia_1) cria receita automática em Dinheiro Digital
      if (newMov.type === 'juro_dia_1' && roundedAmount > 0) {
        const currentProfile = latestStateRef.current.profile;
        const currentTxs = latestStateRef.current.transactions;
        const linkedTx = buildLinkedJuroTransaction(newMov);
        const nextTxs = [linkedTx, ...currentTxs];
        const nextDigital = Math.round(((currentProfile.saldoPos || 0) + roundedAmount) * 100) / 100;
        const nextProfile: UserFinancialProfile = {
          ...currentProfile,
          saldoPos: nextDigital,
          saldoDigital: nextDigital,
          lastUpdated: new Date().toISOString(),
        };

        setTransactions(nextTxs);
        setProfile(nextProfile);
        saveTransactions(nextTxs);
        saveUserProfile(nextProfile);

        try {
          await executeDirectCloudUpsert(
            nextProfile,
            nextTxs,
            latestStateRef.current.goals,
            latestStateRef.current.budgets
          );
        } catch (err) {
          console.warn('Puter KV linked juro upsert note:', err);
        }
      }

      return newMov;
    },
    [persistJurosMovimentos, buildLinkedJuroTransaction, executeDirectCloudUpsert]
  );

  const updateJurosMovimento = useCallback(
    async (updatedMov: JurosMovimento): Promise<void> => {
      const roundedAmount = Math.max(0, Math.round((Number(updatedMov.amount) || 0) * 100) / 100);
      const normalized: JurosMovimento = {
        ...updatedMov,
        amount: roundedAmount,
        description:
          updatedMov.description.trim() ||
          (updatedMov.type === 'juro_dia_1' ? DEFAULT_JUROS_DESCRIPTION : 'Depósito / Tranche'),
      };
      const nextList = latestStateRef.current.jurosMovimentos.map((m) =>
        m.id === normalized.id ? normalized : m
      );
      await persistJurosMovimentos(nextList);

      // Sincronizar transação ligada (Dinheiro Digital) ao editar
      const currentTxs = latestStateRef.current.transactions;
      const currentProfile = latestStateRef.current.profile;
      const existingLinkedTx = currentTxs.find((t) => t.linkedJuroId === normalized.id);

      let nextDigital = currentProfile.saldoPos;
      let nextFisico = currentProfile.saldoFisico || 0;
      let nextTxs: Transaction[] | null = null;

      if (normalized.type === 'juro_dia_1' && roundedAmount > 0) {
        if (existingLinkedTx) {
          // Reverter impacto antigo
          if (existingLinkedTx.accountSource === 'fisico') {
            nextFisico =
              existingLinkedTx.type === 'income'
                ? Math.max(0, Math.round((nextFisico - existingLinkedTx.amount) * 100) / 100)
                : Math.round((nextFisico + existingLinkedTx.amount) * 100) / 100;
          } else {
            nextDigital =
              existingLinkedTx.type === 'income'
                ? Math.max(0, Math.round((nextDigital - existingLinkedTx.amount) * 100) / 100)
                : Math.round((nextDigital + existingLinkedTx.amount) * 100) / 100;
          }
          // Aplicar novo valor em Dinheiro Digital
          nextDigital = Math.round((nextDigital + roundedAmount) * 100) / 100;

          const updatedLinkedTx: Transaction = {
            ...existingLinkedTx,
            amount: roundedAmount,
            date: normalized.date,
            description: normalized.description,
            type: 'income',
            accountSource: 'digital',
            fundOrigin: 'Dinheiro Digital',
          };
          nextTxs = currentTxs.map((t) => (t.id === existingLinkedTx.id ? updatedLinkedTx : t));
        } else {
          // Caso tenha sido convertido de Depósito para Juro Real Recebido
          const createdLinkedTx = buildLinkedJuroTransaction(normalized);
          nextDigital = Math.round((nextDigital + roundedAmount) * 100) / 100;
          nextTxs = [createdLinkedTx, ...currentTxs];
        }
      } else if (existingLinkedTx) {
        // Caso tenha sido convertido de Juro Real Recebido para Depósito: remover receita do Dinheiro Digital
        if (existingLinkedTx.accountSource === 'fisico') {
          nextFisico = Math.max(0, Math.round((nextFisico - existingLinkedTx.amount) * 100) / 100);
        } else {
          nextDigital = Math.max(0, Math.round((nextDigital - existingLinkedTx.amount) * 100) / 100);
        }
        nextTxs = currentTxs.filter((t) => t.id !== existingLinkedTx.id);
      }

      if (nextTxs) {
        const nextProfile: UserFinancialProfile = {
          ...currentProfile,
          saldoPos: nextDigital,
          saldoDigital: nextDigital,
          saldoFisico: nextFisico,
          lastUpdated: new Date().toISOString(),
        };
        setTransactions(nextTxs);
        setProfile(nextProfile);
        saveTransactions(nextTxs);
        saveUserProfile(nextProfile);
        try {
          await executeDirectCloudUpsert(
            nextProfile,
            nextTxs,
            latestStateRef.current.goals,
            latestStateRef.current.budgets
          );
        } catch (err) {
          console.warn('Puter KV linked juro update note:', err);
        }
      }
    },
    [persistJurosMovimentos, buildLinkedJuroTransaction, executeDirectCloudUpsert]
  );

  const deleteJurosMovimento = useCallback(
    async (id: string): Promise<void> => {
      const nextList = latestStateRef.current.jurosMovimentos.filter((m) => m.id !== id);
      await persistJurosMovimentos(nextList);

      // Remover transação ligada no Histórico Geral e recalcular Dinheiro Digital
      const currentTxs = latestStateRef.current.transactions;
      const linkedTx = currentTxs.find((t) => t.linkedJuroId === id);
      if (linkedTx) {
        const currentProfile = latestStateRef.current.profile;
        let nextDigital = currentProfile.saldoPos;
        let nextFisico = currentProfile.saldoFisico || 0;

        if (linkedTx.accountSource === 'fisico') {
          nextFisico =
            linkedTx.type === 'income'
              ? Math.max(0, Math.round((nextFisico - linkedTx.amount) * 100) / 100)
              : Math.round((nextFisico + linkedTx.amount) * 100) / 100;
        } else {
          nextDigital =
            linkedTx.type === 'income'
              ? Math.max(0, Math.round((nextDigital - linkedTx.amount) * 100) / 100)
              : Math.round((nextDigital + linkedTx.amount) * 100) / 100;
        }

        const nextTxs = currentTxs.filter((t) => t.id !== linkedTx.id);
        const nextProfile: UserFinancialProfile = {
          ...currentProfile,
          saldoPos: nextDigital,
          saldoDigital: nextDigital,
          saldoFisico: nextFisico,
          lastUpdated: new Date().toISOString(),
        };

        setTransactions(nextTxs);
        setProfile(nextProfile);
        saveTransactions(nextTxs);
        saveUserProfile(nextProfile);

        try {
          await executeDirectCloudUpsert(
            nextProfile,
            nextTxs,
            latestStateRef.current.goals,
            latestStateRef.current.budgets
          );
        } catch (err) {
          console.warn('Puter KV linked juro delete note:', err);
        }
      }
    },
    [persistJurosMovimentos, executeDirectCloudUpsert]
  );

  const registerDia1InterestPayment = useCallback(
    async (date?: string): Promise<JurosMovimento | null> => {
      const currentList = latestStateRef.current.jurosMovimentos;
      const capitalTotal = currentList.reduce((acc, m) => acc + (Number(m.amount) || 0), 0);
      const interestAmount = Math.round(capitalTotal * (TAXA_JUROS_ANUAL / 12) * 100) / 100;
      if (capitalTotal <= 0 || interestAmount <= 0) return null;

      const entryDate = date || new Date().toISOString().split('T')[0];
      const created = await addJurosMovimento({
        date: entryDate,
        description: DEFAULT_JUROS_DESCRIPTION,
        type: 'juro_dia_1',
        amount: interestAmount,
      });

      try {
        confetti({
          particleCount: 70,
          spread: 60,
          origin: { y: 0.6 },
          colors: ['#10b981', '#00f2fe', '#38bdf8', '#ffffff'],
        });
      } catch {}

      return created;
    },
    [addJurosMovimento]
  );

  // ----------------------------------------------------
  // META & POUPANÇA REAL (ISOLADO DA SALVAGUARDA) - PUTER KV ('meta_poupanca_real_dados')
  // ----------------------------------------------------
  const persistMetaPoupanca = useCallback(async (nextDados: MetaPoupancaRealDados) => {
    lastLocalEditTimestampRef.current = Date.now();
    const normalized: MetaPoupancaRealDados = {
      metaDefinida: Math.max(0, Math.round((Number(nextDados.metaDefinida) || 0) * 100) / 100),
      registos: nextDados.registos || [],
      updatedAt: new Date().toISOString(),
    };
    setMetaPoupancaDados(normalized);
    saveMetaPoupancaRealDados(normalized);
    await saveMetaPoupancaToPuter(normalized);
  }, []);

  const updateMetaPoupancaTarget = useCallback(
    async (target: number) => {
      const current = latestStateRef.current.metaPoupancaDados;
      await persistMetaPoupanca({
        ...current,
        metaDefinida: Math.max(0, Math.round((Number(target) || 0) * 100) / 100),
      });
    },
    [persistMetaPoupanca]
  );

  const addMetaPoupancaRegisto = useCallback(
    async (reg: Omit<MetaPoupancaRegisto, 'id' | 'createdAt'>): Promise<MetaPoupancaRegisto> => {
      const current = latestStateRef.current.metaPoupancaDados;
      const newReg: MetaPoupancaRegisto = {
        ...reg,
        amount: Math.max(0, Math.round((Number(reg.amount) || 0) * 100) / 100),
        note: reg.note.trim() || (current.registos.length === 0 ? 'Valor inicial' : 'Reforço de poupança'),
        id: `mp-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        createdAt: new Date().toISOString(),
      };
      const nextDados: MetaPoupancaRealDados = {
        ...current,
        registos: [...current.registos, newReg],
      };
      await persistMetaPoupanca(nextDados);
      return newReg;
    },
    [persistMetaPoupanca]
  );

  const updateMetaPoupancaRegisto = useCallback(
    async (updatedReg: MetaPoupancaRegisto): Promise<void> => {
      const current = latestStateRef.current.metaPoupancaDados;
      const normalizedReg: MetaPoupancaRegisto = {
        ...updatedReg,
        amount: Math.max(0, Math.round((Number(updatedReg.amount) || 0) * 100) / 100),
        note: updatedReg.note.trim() || 'Reforço de poupança',
      };
      const nextDados: MetaPoupancaRealDados = {
        ...current,
        registos: current.registos.map((r) => (r.id === normalizedReg.id ? normalizedReg : r)),
      };
      await persistMetaPoupanca(nextDados);
    },
    [persistMetaPoupanca]
  );

  const deleteMetaPoupancaRegisto = useCallback(
    async (id: string): Promise<void> => {
      const current = latestStateRef.current.metaPoupancaDados;
      const nextDados: MetaPoupancaRealDados = {
        ...current,
        registos: current.registos.filter((r) => r.id !== id),
      };
      await persistMetaPoupanca(nextDados);
    },
    [persistMetaPoupanca]
  );

  // ----------------------------------------------------
  // ENVELOPES DE PLANOS ANUAIS (DUPLO BOLSO) - PUTER KV ('envelopes_anuais_dados')
  // ----------------------------------------------------
  const persistEnvelopesAnuais = useCallback(async (nextDados: EnvelopesAnuaisDados) => {
    lastLocalEditTimestampRef.current = Date.now();
    const normalized: EnvelopesAnuaisDados = {
      envelopes: Array.isArray(nextDados.envelopes) ? nextDados.envelopes : [],
      updatedAt: new Date().toISOString(),
    };
    setEnvelopesAnuaisDados(normalized);
    saveEnvelopesAnuaisDados(normalized);
    await saveEnvelopesAnuaisToPuter(normalized);
  }, []);

  const addEnvelopeAnual = useCallback(
    async (input: {
      name: string;
      annualPlanAmount: number;
      safetyReserveAmount: number;
      initialAccumulated?: number;
      notes?: string;
    }): Promise<EnvelopeAnual> => {
      const current = latestStateRef.current.envelopesAnuaisDados;
      const now = new Date().toISOString();
      const newEnv: EnvelopeAnual = {
        id: `env-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        name: input.name.trim() || 'Subscrição Anual',
        annualPlanAmount: Math.max(0, Math.round((Number(input.annualPlanAmount) || 0) * 100) / 100),
        safetyReserveAmount: Math.max(0, Math.round((Number(input.safetyReserveAmount) || 0) * 100) / 100),
        accumulatedAmount: Math.max(0, Math.round((Number(input.initialAccumulated) || 0) * 100) / 100),
        renewalsCount: 0,
        notes: input.notes?.trim() || undefined,
        createdAt: now,
        updatedAt: now,
      };
      await persistEnvelopesAnuais({
        ...current,
        envelopes: [newEnv, ...current.envelopes],
      });
      return newEnv;
    },
    [persistEnvelopesAnuais]
  );

  const updateEnvelopeAnual = useCallback(
    async (updatedEnv: EnvelopeAnual): Promise<void> => {
      const current = latestStateRef.current.envelopesAnuaisDados;
      const normalized: EnvelopeAnual = {
        ...updatedEnv,
        name: updatedEnv.name.trim() || 'Subscrição Anual',
        annualPlanAmount: Math.max(0, Math.round((Number(updatedEnv.annualPlanAmount) || 0) * 100) / 100),
        safetyReserveAmount: Math.max(0, Math.round((Number(updatedEnv.safetyReserveAmount) || 0) * 100) / 100),
        accumulatedAmount: Math.max(0, Math.round((Number(updatedEnv.accumulatedAmount) || 0) * 100) / 100),
        updatedAt: new Date().toISOString(),
      };
      await persistEnvelopesAnuais({
        ...current,
        envelopes: current.envelopes.map((e) => (e.id === normalized.id ? normalized : e)),
      });
    },
    [persistEnvelopesAnuais]
  );

  const deleteEnvelopeAnual = useCallback(
    async (id: string): Promise<void> => {
      const current = latestStateRef.current.envelopesAnuaisDados;
      await persistEnvelopesAnuais({
        ...current,
        envelopes: current.envelopes.filter((e) => e.id !== id),
      });
    },
    [persistEnvelopesAnuais]
  );

  const alocarValorEnvelopeAnual = useCallback(
    async (id: string, amount: number): Promise<void> => {
      const safeAmount = Math.max(0, Math.round((Number(amount) || 0) * 100) / 100);
      if (safeAmount <= 0) return;
      const current = latestStateRef.current.envelopesAnuaisDados;
      const nextEnvelopes = current.envelopes.map((env) => {
        if (env.id !== id) return env;
        const nextAccumulated = Math.round((env.accumulatedAmount + safeAmount) * 100) / 100;
        const totalBlindar = Math.round((env.annualPlanAmount + env.safetyReserveAmount) * 100) / 100;
        if (env.accumulatedAmount < totalBlindar && nextAccumulated >= totalBlindar && totalBlindar > 0) {
          try {
            confetti({
              particleCount: 90,
              spread: 65,
              origin: { y: 0.6 },
              colors: ['#00f2fe', '#10b981', '#38bdf8', '#ffffff'],
            });
          } catch {}
        }
        return {
          ...env,
          accumulatedAmount: nextAccumulated,
          updatedAt: new Date().toISOString(),
        };
      });
      await persistEnvelopesAnuais({
        ...current,
        envelopes: nextEnvelopes,
      });
    },
    [persistEnvelopesAnuais]
  );

  const pagarRenovarEnvelopeAnual = useCallback(
    async (id: string): Promise<void> => {
      const current = latestStateRef.current.envelopesAnuaisDados;
      const now = new Date().toISOString();
      const nextEnvelopes = current.envelopes.map((env) => {
        if (env.id !== id) return env;
        if (env.accumulatedAmount < env.annualPlanAmount) return env;
        // Deduct ONLY the annualPlanAmount, preserving the safetyReserveAmount (and any surplus) intact for the next cycle
        const nextAccumulated = Math.max(
          0,
          Math.round((env.accumulatedAmount - env.annualPlanAmount) * 100) / 100
        );
        try {
          confetti({
            particleCount: 70,
            spread: 60,
            origin: { y: 0.6 },
            colors: ['#10b981', '#00f2fe', '#ffffff'],
          });
        } catch {}
        return {
          ...env,
          accumulatedAmount: nextAccumulated,
          renewalsCount: (env.renewalsCount || 0) + 1,
          lastRenewedAt: now,
          updatedAt: now,
        };
      });
      await persistEnvelopesAnuais({
        ...current,
        envelopes: nextEnvelopes,
      });
    },
    [persistEnvelopesAnuais]
  );

  // Helper: Strict balance bucket resolution (Digital vs Físico)
  const resolveIsPhysicalSource = useCallback(
    (tx: {
      fundOrigin?: string;
      accountSource?: 'digital' | 'fisico';
      tags?: string[];
      paymentMethod?: string;
    }): boolean => {
      if (
        tx.fundOrigin === 'Dinheiro Guardado (Físico)' ||
        tx.fundOrigin === 'Dinheiro Físico (Guardado)'
      ) {
        return true;
      }
      if (
        tx.fundOrigin === 'Dinheiro Digital' ||
        tx.fundOrigin === 'Fonte de Rendimento Mensal'
      ) {
        return false;
      }
      if (tx.accountSource === 'fisico') return true;
      if (tx.accountSource === 'digital') return false;
      if (tx.tags?.some((t) => t.toLowerCase() === 'numerário' || t.toLowerCase() === 'numerario')) {
        return true;
      }
      if (
        tx.paymentMethod === 'Dinheiro' &&
        !tx.tags?.some((t) => t.toLowerCase().includes('revolut') || t.toLowerCase().includes('mb way'))
      ) {
        return true;
      }
      return false;
    },
    []
  );

  const resolveDefaultFundOrigin = useCallback(
    (type: 'income' | 'expense', isPhysical: boolean, existingOrigin?: string) => {
      if (existingOrigin) return existingOrigin;
      if (type === 'income') {
        return isPhysical ? 'Dinheiro Guardado (Físico)' : 'Dinheiro Digital';
      }
      return isPhysical ? 'Dinheiro Físico (Guardado)' : 'Dinheiro Digital';
    },
    []
  );

  // ----------------------------------------------------
  // TRANSACTIONS: IMMEDIATE REAL-TIME PERSISTENCE TO PUTER KV
  // ----------------------------------------------------
  const addTransaction = useCallback(
    async (tx: Omit<Transaction, 'id' | 'createdAt'>): Promise<Transaction> => {
      lastLocalEditTimestampRef.current = Date.now();
      const currentProfile = latestStateRef.current.profile;
      const currentTxs = latestStateRef.current.transactions;

      const isPhysical = resolveIsPhysicalSource(tx);
      const resolvedFundOrigin = resolveDefaultFundOrigin(tx.type, isPhysical, tx.fundOrigin);

      const newTx: Transaction = {
        ...tx,
        id: `tx-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        accountSource: isPhysical ? 'fisico' : 'digital',
        fundOrigin: resolvedFundOrigin,
        createdAt: new Date().toISOString(),
      };

      const nextTxs = [newTx, ...currentTxs];
      setTransactions(nextTxs);

      let nextDigital = currentProfile.saldoPos;
      let nextFisico = currentProfile.saldoFisico || 0;

      if (isPhysical) {
        if (tx.type === 'income') {
          nextFisico = Math.round((nextFisico + tx.amount) * 100) / 100;
        } else {
          nextFisico = Math.max(0, Math.round((nextFisico - tx.amount) * 100) / 100);
        }
      } else {
        if (tx.type === 'income') {
          nextDigital = Math.round((nextDigital + tx.amount) * 100) / 100;
        } else {
          nextDigital = Math.max(0, Math.round((nextDigital - tx.amount) * 100) / 100);
        }
      }

      const nextProfile = {
        ...currentProfile,
        saldoPos: nextDigital,
        saldoDigital: nextDigital,
        saldoFisico: nextFisico,
        lastUpdated: new Date().toISOString(),
      };

      // 1. Instant optimistic local UI update
      setProfile(nextProfile);
      saveUserProfile(nextProfile);
      saveTransactions(nextTxs);

      // 2. Direct, immediate persistence to Puter KV Store (User-Pays)
      try {
        await executeDirectCloudUpsert(nextProfile, nextTxs, latestStateRef.current.goals, latestStateRef.current.budgets);
      } catch (err) {
        console.warn('Puter KV direct upsert note:', err);
      }

      return newTx;
    },
    [executeDirectCloudUpsert, resolveIsPhysicalSource, resolveDefaultFundOrigin]
  );

  const updateTransaction = useCallback(
    async (updatedTx: Transaction): Promise<void> => {
      lastLocalEditTimestampRef.current = Date.now();
      const currentProfile = latestStateRef.current.profile;
      const currentTxs = latestStateRef.current.transactions;

      const oldTx = currentTxs.find((t) => t.id === updatedTx.id);
      let nextDigital = currentProfile.saldoPos;
      let nextFisico = currentProfile.saldoFisico || 0;

      // Strict balance isolation: reverse oldTx from its original source, apply updatedTx to its target source
      if (oldTx) {
        const oldIsPhysical = resolveIsPhysicalSource(oldTx);
        if (oldIsPhysical) {
          if (oldTx.type === 'income') {
            nextFisico = Math.max(0, Math.round((nextFisico - oldTx.amount) * 100) / 100);
          } else {
            nextFisico = Math.round((nextFisico + oldTx.amount) * 100) / 100;
          }
        } else {
          if (oldTx.type === 'income') {
            nextDigital = Math.max(0, Math.round((nextDigital - oldTx.amount) * 100) / 100);
          } else {
            nextDigital = Math.round((nextDigital + oldTx.amount) * 100) / 100;
          }
        }
      }

      const newIsPhysical = resolveIsPhysicalSource(updatedTx);
      const normalizedTx: Transaction = {
        ...updatedTx,
        accountSource: newIsPhysical ? 'fisico' : 'digital',
        fundOrigin: resolveDefaultFundOrigin(updatedTx.type, newIsPhysical, updatedTx.fundOrigin),
      };

      if (newIsPhysical) {
        if (normalizedTx.type === 'income') {
          nextFisico = Math.round((nextFisico + normalizedTx.amount) * 100) / 100;
        } else {
          nextFisico = Math.max(0, Math.round((nextFisico - normalizedTx.amount) * 100) / 100);
        }
      } else {
        if (normalizedTx.type === 'income') {
          nextDigital = Math.round((nextDigital + normalizedTx.amount) * 100) / 100;
        } else {
          nextDigital = Math.max(0, Math.round((nextDigital - normalizedTx.amount) * 100) / 100);
        }
      }

      const nextTxs = currentTxs.map((t) => (t.id === normalizedTx.id ? normalizedTx : t));
      const nextProfile = {
        ...currentProfile,
        saldoPos: nextDigital,
        saldoDigital: nextDigital,
        saldoFisico: nextFisico,
        lastUpdated: new Date().toISOString(),
      };

      setTransactions(nextTxs);
      setProfile(nextProfile);
      saveUserProfile(nextProfile);
      saveTransactions(nextTxs);

      try {
        await executeDirectCloudUpsert(nextProfile, nextTxs, latestStateRef.current.goals, latestStateRef.current.budgets);
      } catch (err) {
        console.warn('Puter KV update note:', err);
      }

      // Se a transação estiver ligada a um Juro Real Recebido, sincronizar o registo na aba % Juros
      if (normalizedTx.linkedJuroId) {
        const currentJuros = latestStateRef.current.jurosMovimentos;
        const hasLinkedJuro = currentJuros.some((m) => m.id === normalizedTx.linkedJuroId);
        if (hasLinkedJuro) {
          const nextJuros = currentJuros.map((m) =>
            m.id === normalizedTx.linkedJuroId
              ? {
                  ...m,
                  amount: Math.max(0, Math.round((Number(normalizedTx.amount) || 0) * 100) / 100),
                  date: normalizedTx.date,
                  description: normalizedTx.description || m.description,
                }
              : m
          );
          await persistJurosMovimentos(nextJuros);
        }
      }
    },
    [executeDirectCloudUpsert, resolveIsPhysicalSource, resolveDefaultFundOrigin, persistJurosMovimentos]
  );

  const deleteTransaction = useCallback(
    async (id: string): Promise<void> => {
      lastLocalEditTimestampRef.current = Date.now();
      const currentProfile = latestStateRef.current.profile;
      const currentTxs = latestStateRef.current.transactions;

      const txToDelete = currentTxs.find((t) => t.id === id);
      let nextDigital = currentProfile.saldoPos;
      let nextFisico = currentProfile.saldoFisico || 0;

      if (txToDelete) {
        const isPhysical = resolveIsPhysicalSource(txToDelete);
        if (isPhysical) {
          if (txToDelete.type === 'income') {
            nextFisico = Math.max(0, Math.round((nextFisico - txToDelete.amount) * 100) / 100);
          } else {
            nextFisico = Math.round((nextFisico + txToDelete.amount) * 100) / 100;
          }
        } else {
          if (txToDelete.type === 'income') {
            nextDigital = Math.max(0, Math.round((nextDigital - txToDelete.amount) * 100) / 100);
          } else {
            nextDigital = Math.round((nextDigital + txToDelete.amount) * 100) / 100;
          }
        }
      }

      const nextTxs = currentTxs.filter((t) => t.id !== id);
      const nextProfile = {
        ...currentProfile,
        saldoPos: nextDigital,
        saldoDigital: nextDigital,
        saldoFisico: nextFisico,
        lastUpdated: new Date().toISOString(),
      };

      setTransactions(nextTxs);
      setProfile(nextProfile);
      saveUserProfile(nextProfile);
      saveTransactions(nextTxs);

      try {
        await executeDirectCloudUpsert(nextProfile, nextTxs, latestStateRef.current.goals, latestStateRef.current.budgets);
      } catch (err) {
        console.warn('Puter KV delete note:', err);
      }

      // Se a transação apagada pertencer a um "Juro Real Recebido", remover também da aba % Juros e recalcular Capital
      if (txToDelete?.linkedJuroId) {
        const nextJuros = latestStateRef.current.jurosMovimentos.filter(
          (m) => m.id !== txToDelete.linkedJuroId
        );
        if (nextJuros.length !== latestStateRef.current.jurosMovimentos.length) {
          await persistJurosMovimentos(nextJuros);
        }
      }
    },
    [executeDirectCloudUpsert, resolveIsPhysicalSource, persistJurosMovimentos]
  );

  // Goals
  const addGoal = useCallback(
    (goal: Omit<FinancialGoal, 'id'>) => {
      lastLocalEditTimestampRef.current = Date.now();
      const newGoal: FinancialGoal = {
        ...goal,
        id: `goal-${Date.now()}`,
      };
      const nextGoals = [...goals, newGoal];
      setGoals(nextGoals);
      scheduleCloudPersist(profile, transactions, nextGoals);
    },
    [goals, profile, transactions, scheduleCloudPersist]
  );

  const updateGoal = useCallback(
    (updatedGoal: FinancialGoal) => {
      lastLocalEditTimestampRef.current = Date.now();
      const nextGoals = goals.map((g) => (g.id === updatedGoal.id ? updatedGoal : g));
      setGoals(nextGoals);
      scheduleCloudPersist(profile, transactions, nextGoals);
    },
    [goals, profile, transactions, scheduleCloudPersist]
  );

  const deleteGoal = useCallback(
    (id: string) => {
      lastLocalEditTimestampRef.current = Date.now();
      const nextGoals = goals.filter((g) => g.id !== id);
      setGoals(nextGoals);
      scheduleCloudPersist(profile, transactions, nextGoals);
    },
    [goals, profile, transactions, scheduleCloudPersist]
  );

  const contributeToGoal = useCallback(
    (goalId: string, amount: number, deductFrom: 'saldoPos' | 'salvaguarda' | 'none') => {
      if (amount <= 0) return;
      lastLocalEditTimestampRef.current = Date.now();

      let nextProfile = { ...profile };
      if (deductFrom === 'saldoPos') {
        const nextPos = Math.max(0, nextProfile.saldoPos - amount);
        nextProfile.saldoPos = nextPos;
        nextProfile.saldoDigital = nextPos;
      } else if (deductFrom === 'salvaguarda') {
        nextProfile.salvaguarda = Math.max(0, nextProfile.salvaguarda - amount);
      }

      const nextGoals = goals.map((g) => {
        if (g.id === goalId) {
          const newAmount = g.currentAmount + amount;
          const wasCompleted = g.isCompleted || false;
          const isNowCompleted = newAmount >= g.targetAmount;

          if (!wasCompleted && isNowCompleted) {
            try {
              confetti({
                particleCount: 80,
                spread: 60,
                origin: { y: 0.6 },
                colors: ['#00f2fe', '#38bdf8', '#3b82f6', '#10b981', '#ffffff'],
              });
            } catch {}
          }

          return {
            ...g,
            currentAmount: newAmount,
            isCompleted: isNowCompleted,
          };
        }
        return g;
      });

      setGoals(nextGoals);
      setProfile(nextProfile);
      saveUserProfile(nextProfile);
      scheduleCloudPersist(nextProfile, transactions, nextGoals);
    },
    [profile, goals, transactions, scheduleCloudPersist]
  );

  // ----------------------------------------------------
  // DIGITALANGELO SERVICES (GESTÃO DINÂMICA DE PLANOS)
  // ----------------------------------------------------
  const addService = useCallback((service: Omit<DigitalAngeloService, 'id'>) => {
    lastLocalEditTimestampRef.current = Date.now();
    const newSvc: DigitalAngeloService = {
      ...service,
      id: `svc-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      createdAt: new Date().toISOString(),
    };
    setServices((prev) => {
      const next = [...prev, newSvc];
      saveDigitalAngeloServices(next);
      saveServicesToPuter(next);
      return next;
    });
  }, []);

  const updateService = useCallback((service: DigitalAngeloService) => {
    lastLocalEditTimestampRef.current = Date.now();
    setServices((prev) => {
      const next = prev.map((s) => (s.id === service.id ? service : s));
      saveDigitalAngeloServices(next);
      saveServicesToPuter(next);
      return next;
    });
  }, []);

  const deleteService = useCallback((id: string) => {
    lastLocalEditTimestampRef.current = Date.now();
    setServices((prev) => {
      const next = prev.filter((s) => s.id !== id);
      saveDigitalAngeloServices(next);
      saveServicesToPuter(next);
      return next;
    });
  }, []);

  const updateBudget = useCallback(
    (category: TransactionCategory, limit: number) => {
      lastLocalEditTimestampRef.current = Date.now();
      let nextBudgets: CategoryBudget[];
      const exists = budgets.some((b) => b.category === category);
      if (exists) {
        nextBudgets = budgets.map((b) => (b.category === category ? { ...b, monthlyLimit: limit } : b));
      } else {
        nextBudgets = [...budgets, { category, monthlyLimit: limit }];
      }
      setBudgets(nextBudgets);
      scheduleCloudPersist(profile, transactions, goals, nextBudgets);
    },
    [budgets, profile, transactions, goals, scheduleCloudPersist]
  );

  const deleteBudget = useCallback(
    (category: TransactionCategory) => {
      lastLocalEditTimestampRef.current = Date.now();
      const nextBudgets = budgets.filter((b) => b.category !== category);
      setBudgets(nextBudgets);
      scheduleCloudPersist(profile, transactions, goals, nextBudgets);
    },
    [budgets, profile, transactions, goals, scheduleCloudPersist]
  );

  // Freelancer Proposals & Receipts Management
  const addPendingReceivable = useCallback(
    (receivable: Omit<PendingReceivable, 'id' | 'createdAt'>) => {
      lastLocalEditTimestampRef.current = Date.now();
      const newRec: PendingReceivable = {
        ...receivable,
        id: `rec-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        createdAt: new Date().toISOString(),
      };
      const next = [newRec, ...pendingReceivables];
      setPendingReceivables(next);
      savePendingReceivables(next);
    },
    [pendingReceivables]
  );

  const updatePendingReceivable = useCallback(
    (updated: PendingReceivable) => {
      lastLocalEditTimestampRef.current = Date.now();
      const next = pendingReceivables.map((r) => (r.id === updated.id ? updated : r));
      setPendingReceivables(next);
      savePendingReceivables(next);
    },
    [pendingReceivables]
  );

  const deletePendingReceivable = useCallback(
    (id: string) => {
      lastLocalEditTimestampRef.current = Date.now();
      const next = pendingReceivables.filter((r) => r.id !== id);
      setPendingReceivables(next);
      savePendingReceivables(next);
    },
    [pendingReceivables]
  );

  const markReceivablePaidWithReceipt = useCallback(
    async (id: string, receiptData: { fileName: string; filePath?: string; dataUrl?: string }) => {
      lastLocalEditTimestampRef.current = Date.now();
      const target = pendingReceivables.find((r) => r.id === id);
      if (!target) return;

      const now = new Date();
      const monthNames = [
        'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
        'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
      ];
      const monthName = monthNames[now.getMonth()];
      const year = now.getFullYear();

      let resolvedFilePath = receiptData.filePath;
      if (!resolvedFilePath && receiptData.dataUrl) {
        try {
          const res = await saveReceiptToPuterFS(year, monthName, receiptData.fileName, receiptData.dataUrl);
          resolvedFilePath = res.filePath;
        } catch {}
      }

      // 1. Update receivable to "Pago"
      const updatedList = pendingReceivables.map((r) => {
        if (r.id === id) {
          return {
            ...r,
            status: 'pago' as const,
            receiptFileName: receiptData.fileName,
            receiptFilePath: resolvedFilePath,
            receiptDataUrl: receiptData.dataUrl,
            paidAt: now.toISOString(),
          };
        }
        return r;
      });
      setPendingReceivables(updatedList);
      savePendingReceivables(updatedList);

      // 2. Automatically register the income into Digital balance
      await addTransaction({
        description: `Recebimento: ${target.clientName} (${target.serviceDescription})`,
        amount: target.amount,
        type: 'income',
        category: 'Freelance & Serviços',
        paymentMethod: 'MB WAY',
        accountSource: 'digital',
        fundOrigin: 'Fonte de Rendimento Mensal',
        tags: ['MB WAY', 'Freelance'],
        serviceCategory: target.serviceCategory || 'Freelance',
        effortLevel: target.effortLevel,
        receiptAttachment: resolvedFilePath || receiptData.fileName,
        date: now.toISOString().split('T')[0],
        notes: `Comprovativo associado: ${receiptData.fileName}`,
      });

      try {
        confetti({
          particleCount: 90,
          spread: 70,
          origin: { y: 0.6 },
          colors: ['#00f2fe', '#38bdf8', '#10b981', '#3b82f6'],
        });
      } catch {}
    },
    [pendingReceivables, addTransaction]
  );

  const togglePrivacyMode = useCallback(() => {
    setPrivacyModeState((prev) => !prev);
  }, []);

  const updateCurrency = useCallback(
    (currency: CurrencyCode) => {
      lastLocalEditTimestampRef.current = Date.now();
      const nextProfile = { ...profile, currency };
      setProfile(nextProfile);
      saveUserProfile(nextProfile);
      scheduleCloudPersist(nextProfile);
    },
    [profile, scheduleCloudPersist]
  );

  const updateProfile = useCallback(
    (data: Partial<UserFinancialProfile>) => {
      lastLocalEditTimestampRef.current = Date.now();
      const nextProfile = {
        ...profile,
        ...data,
        lastUpdated: new Date().toISOString(),
      };
      setProfile(nextProfile);
      saveUserProfile(nextProfile);
      scheduleCloudPersist(nextProfile);
    },
    [profile, scheduleCloudPersist]
  );

  const syncWithCloud = useCallback(async () => {
    try {
      setIsSavingCloud(true);
      const userId = profile.userId || activeUserId || getAnonymousUserId();

      const result = await saveUserDataToPuter(
        userId,
        latestStateRef.current.profile,
        latestStateRef.current.transactions,
        latestStateRef.current.goals,
        latestStateRef.current.budgets
      );

      await saveServicesToPuter(latestStateRef.current.services);
      await saveJurosMovimentosToPuter(latestStateRef.current.jurosMovimentos);
      await saveMetaPoupancaToPuter(latestStateRef.current.metaPoupancaDados);
      await saveEnvelopesAnuaisToPuter(latestStateRef.current.envelopesAnuaisDados);

      return result;
    } finally {
      setIsSavingCloud(false);
    }
  }, [profile.userId, activeUserId]);

  const logout = useCallback(async () => {
    await signOutPuter();
    clearLocalStorageData();
    setProfile(DEFAULT_PROFILE);
    setTransactions([]);
    setGoals([]);
    setBudgets([]);
    setPendingReceivables([]);
    setContaRemuneradaSaldo(0);
    setJurosMovimentos([]);
    setMetaPoupancaDados(DEFAULT_META_POUPANCA_DADOS);
    setEnvelopesAnuaisDados(DEFAULT_ENVELOPES_ANUAIS_DADOS);
    setActiveUserEmail(null);
    setActiveUserId(null);
    await checkCloudAuth();
  }, [checkCloudAuth]);

  const resetToCleanState = useCallback(() => {
    clearLocalStorageData();
    setProfile(DEFAULT_PROFILE);
    setTransactions([]);
    setGoals([]);
    setBudgets([]);
    setPendingReceivables([]);
    setContaRemuneradaSaldo(0);
    setJurosMovimentos([]);
    setMetaPoupancaDados(DEFAULT_META_POUPANCA_DADOS);
    setEnvelopesAnuaisDados(DEFAULT_ENVELOPES_ANUAIS_DADOS);
    setServices(loadDigitalAngeloServices());
  }, []);

  const contextValue = useMemo(
    () => ({
      profile,
      transactions,
      goals,
      budgets,
      pendingReceivables,
      services,
      privacyMode,
      cloudState,
      supabaseState: cloudState,
      isAuthenticated: !!activeUserEmail,
      activeUserEmail,
      activeUserId,
      isHydrating,
      isSavingCloud,
      saldoDigital,
      saldoFisico,
      includePhysicalInTotal,
      saldoPrincipal,
      metaReal,
      salvaguardaTarget,
      salvaguardaRemaining,
      salvaguardaProgress,
      isSalvaguardaActiveThisMonth,
      totalIncomeMonth,
      totalExpenseMonth,
      netCashflowMonth,
      savingsRateMonth,
      reserveCoverageMonths,
      healthScore,
      monthlyBudgetCeiling,
      budgetSpentPercentage,
      budgetRemaining,
      budgetTrafficLight,
      updateMonthlyBudgetCeiling,
      contaRemuneradaSaldo,
      jurosMovimentos,
      jurosDia1Pending,
      syncJurosComDinheiroDigital,
      updateContaRemuneradaSaldo,
      capitalizeInterestDia1,
      addJurosMovimento,
      updateJurosMovimento,
      deleteJurosMovimento,
      registerDia1InterestPayment,
      metaPoupancaDados,
      updateMetaPoupancaTarget,
      addMetaPoupancaRegisto,
      updateMetaPoupancaRegisto,
      deleteMetaPoupancaRegisto,
      envelopesAnuaisDados,
      addEnvelopeAnual,
      updateEnvelopeAnual,
      deleteEnvelopeAnual,
      alocarValorEnvelopeAnual,
      pagarRenovarEnvelopeAnual,
      updateSaldoPos,
      updateSaldoDigital,
      updateSaldoFisico,
      toggleIncludePhysicalInTotal,
      updateSalvaguarda,
      updateSalvaguardaTarget,
      toggleSalvaguardaMonth,
      quickAdjustBalance,
      transferBetweenBalances,
      addTransaction,
      updateTransaction,
      deleteTransaction,
      addGoal,
      updateGoal,
      deleteGoal,
      contributeToGoal,
      addService,
      updateService,
      deleteService,
      updateBudget,
      deleteBudget,
      addPendingReceivable,
      updatePendingReceivable,
      deletePendingReceivable,
      markReceivablePaidWithReceipt,
      togglePrivacyMode,
      updateCurrency,
      updateProfile,
      checkCloudAuth,
      checkSupabase: checkCloudAuth,
      loginWithPuter,
      syncWithCloud,
      syncWithSupabase: syncWithCloud,
      logout,
      resetToCleanState,
    }),
    [
      profile,
      transactions,
      goals,
      budgets,
      pendingReceivables,
      services,
      privacyMode,
      cloudState,
      activeUserEmail,
      activeUserId,
      isHydrating,
      isSavingCloud,
      saldoDigital,
      saldoFisico,
      includePhysicalInTotal,
      saldoPrincipal,
      metaReal,
      salvaguardaTarget,
      salvaguardaRemaining,
      salvaguardaProgress,
      isSalvaguardaActiveThisMonth,
      totalIncomeMonth,
      totalExpenseMonth,
      netCashflowMonth,
      savingsRateMonth,
      reserveCoverageMonths,
      healthScore,
      monthlyBudgetCeiling,
      budgetSpentPercentage,
      budgetRemaining,
      budgetTrafficLight,
      updateMonthlyBudgetCeiling,
      contaRemuneradaSaldo,
      jurosMovimentos,
      jurosDia1Pending,
      syncJurosComDinheiroDigital,
      updateContaRemuneradaSaldo,
      capitalizeInterestDia1,
      addJurosMovimento,
      updateJurosMovimento,
      deleteJurosMovimento,
      registerDia1InterestPayment,
      metaPoupancaDados,
      updateMetaPoupancaTarget,
      addMetaPoupancaRegisto,
      updateMetaPoupancaRegisto,
      deleteMetaPoupancaRegisto,
      envelopesAnuaisDados,
      addEnvelopeAnual,
      updateEnvelopeAnual,
      deleteEnvelopeAnual,
      alocarValorEnvelopeAnual,
      pagarRenovarEnvelopeAnual,
      updateSaldoPos,
      updateSaldoDigital,
      updateSaldoFisico,
      toggleIncludePhysicalInTotal,
      updateSalvaguarda,
      updateSalvaguardaTarget,
      toggleSalvaguardaMonth,
      quickAdjustBalance,
      transferBetweenBalances,
      addTransaction,
      updateTransaction,
      deleteTransaction,
      addGoal,
      updateGoal,
      deleteGoal,
      contributeToGoal,
      addService,
      updateService,
      deleteService,
      updateBudget,
      deleteBudget,
      addPendingReceivable,
      updatePendingReceivable,
      deletePendingReceivable,
      markReceivablePaidWithReceipt,
      togglePrivacyMode,
      updateCurrency,
      updateProfile,
      checkCloudAuth,
      loginWithPuter,
      syncWithCloud,
      logout,
      resetToCleanState,
    ]
  );

  return <FinanceContext.Provider value={contextValue}>{children}</FinanceContext.Provider>;
};

export const useFinance = () => {
  const context = useContext(FinanceContext);
  if (!context) {
    throw new Error('useFinance must be used within a FinanceProvider');
  }
  return context;
};
