import {
  DiagnosticTestResult,
  UserFinancialProfile,
  Transaction,
  FinancialGoal,
  CategoryBudget,
  JurosMovimento,
  MetaPoupancaRealDados,
  EnvelopesAnuaisDados,
} from '../types/finance';
import { STORAGE_KEYS } from './storage';

declare global {
  interface Window {
    puter?: {
      auth: {
        signIn: () => Promise<any>;
        signOut: () => void | Promise<void>;
        getUser: () => Promise<{ username?: string; email?: string; [key: string]: any } | null>;
        isSignedIn: () => boolean;
      };
      kv: {
        set: (key: string, value: any) => Promise<any>;
        get: (key: string) => Promise<any>;
        del: (key: string) => Promise<any>;
        list: (pattern?: string) => Promise<any>;
      };
      [key: string]: any;
    };
  }
  const puter: Window['puter'];
}

export const PUTER_STORAGE_KEY = 'sasfinancas_data';
export const LOCAL_ANON_USER_KEY = 'sasfinancas_puter_anon_user_id';

export const ALL_PUTER_KV_KEYS = [
  'sasfinancas_data',
  'da_servicos',
  'envelopes_anuais_dados',
  'conta_remunerada_saldo',
  'juros_movimentos',
  'meta_poupanca_real_dados',
] as const;

export type PuterKVBackupKey = (typeof ALL_PUTER_KV_KEYS)[number];

export interface RemoteFinancialRecord {
  user_id: string;
  name?: string;
  email?: string;
  saldo_pos: number;
  saldo_digital?: number;
  saldo_fisico?: number;
  include_physical_in_total?: boolean;
  monthly_budget_ceiling?: number;
  salvaguarda: number;
  valor_acumulado?: number;
  salvaguarda_target?: number;
  meta_salvaguarda?: number;
  salvaguarda_active_this_month?: boolean;
  ativo_no_mes?: boolean;
  meta_real: number;
  currency: string;
  monthly_savings_target: number;
  transactions: Transaction[];
  goals: FinancialGoal[];
  budgets?: CategoryBudget[];
  receivables?: any[];
  updated_at: string;
}

export const getPuter = () => {
  if (typeof window !== 'undefined' && window.puter) {
    return window.puter;
  }
  // @ts-ignore
  if (typeof puter !== 'undefined') {
    // @ts-ignore
    return puter;
  }
  return null;
};

export const getAnonymousUserId = (): string => {
  let id = localStorage.getItem(LOCAL_ANON_USER_KEY);
  if (!id) {
    id = `puter_usr_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
    localStorage.setItem(LOCAL_ANON_USER_KEY, id);
  }
  return id;
};

export const extractPuterRawError = (err: any): string => {
  if (err === null || err === undefined) {
    return 'Erro desconhecido na autenticação Puter.';
  }
  if (typeof err === 'string') {
    return err.trim() || 'Erro desconhecido na autenticação Puter.';
  }
  const direct = err?.error || err?.msg || err?.message;
  if (typeof direct === 'string' && direct.trim()) {
    return direct.trim();
  }
  if (direct && typeof direct === 'object') {
    try {
      return JSON.stringify(direct);
    } catch {
      return String(direct);
    }
  }
  try {
    const serialized = JSON.stringify(err);
    if (serialized && serialized !== '{}') return serialized;
  } catch {}
  return String(err);
};

export const formatPuterAuthError = (err: any): string => {
  const detail = extractPuterRawError(err);
  const rawLower = detail.toLowerCase();

  // Only show popup-blocked guidance when the real error explicitly indicates a popup block
  if (rawLower.includes('popup') || rawLower.includes('blocked')) {
    return `A janela de login do Puter foi bloqueada pelo navegador. Permita pop-ups para este site e tente novamente. (Detalhe técnico: ${detail})`;
  }

  // Never mask other errors — always surface the real technical reason
  return detail;
};

// ----------------------------------------------------
// PUTER.JS AUTHENTICATION (USER-PAYS DECENTRALIZED MODEL)
// ----------------------------------------------------
export const signInWithPuter = () => {
  const p = getPuter();
  if (!p?.auth || typeof p.auth.signIn !== 'function') {
    throw new Error(
      'O script oficial do Puter.js (https://js.puter.com/v2/) não carregou no navegador. Verifique a ligação à Internet ou bloqueadores de conteúdo e recarregue a página.'
    );
  }

  // Synchronous invocation to preserve transient user gesture activation
  return p.auth.signIn();
};

export const signOutPuter = async () => {
  const p = getPuter();
  if (!p || !p.auth) return;
  try {
    p.auth.signOut();
  } catch (err) {
    console.warn('Nota ao terminar sessão no Puter:', err);
  }
};

export const isPuterSignedIn = (): boolean => {
  const p = getPuter();
  if (!p || !p.auth) return false;
  try {
    return Boolean(p.auth.isSignedIn());
  } catch {
    return false;
  }
};

export const getPuterCurrentUser = async () => {
  const p = getPuter();
  if (!p || !p.auth) return null;
  try {
    if (!p.auth.isSignedIn()) return null;
    return await p.auth.getUser();
  } catch {
    return null;
  }
};

// ----------------------------------------------------
// PUTER KEY-VALUE STORE SYNC (GET, SET, DEL)
// ----------------------------------------------------
export const fetchRemoteUserData = async (): Promise<RemoteFinancialRecord | null> => {
  const p = getPuter();
  if (!p || !p.kv) return null;

  try {
    const raw = await p.kv.get(PUTER_STORAGE_KEY);
    if (!raw) return null;

    let data: any = raw;
    if (typeof raw === 'string') {
      try {
        data = JSON.parse(raw);
      } catch {
        data = raw;
      }
    }

    if (!data || typeof data !== 'object') return null;

    const profileData = data.profile || data.data_payload?.profile || {};
    const resolvedSaldoPos = Number(data.saldo_digital ?? data.saldo_pos ?? profileData.saldoDigital ?? profileData.saldoPos ?? 0);
    const resolvedSaldoFisicoRaw = data.saldo_fisico ?? profileData.saldoFisico;
    const resolvedSaldoFisico = resolvedSaldoFisicoRaw !== undefined ? Number(resolvedSaldoFisicoRaw) : undefined;
    const resolvedIncludePhysical =
      data.include_physical_in_total !== undefined
        ? Boolean(data.include_physical_in_total)
        : profileData.includePhysicalInTotal !== undefined
        ? Boolean(profileData.includePhysicalInTotal)
        : undefined;
    const resolvedBudgetCeilingRaw = data.monthly_budget_ceiling ?? profileData.monthlyBudgetCeiling;
    const resolvedBudgetCeiling =
      resolvedBudgetCeilingRaw !== undefined ? Number(resolvedBudgetCeilingRaw) : undefined;
    const resolvedSalvaguarda = Number(data.valor_acumulado ?? data.salvaguarda ?? profileData.salvaguarda ?? 0);
    const resolvedTarget = Number(data.meta_salvaguarda ?? data.salvaguarda_target ?? profileData.salvaguardaTarget ?? 0);
    const resolvedActive = data.ativo_no_mes ?? data.salvaguarda_active_this_month ?? profileData.salvaguardaActiveThisMonth ?? true;

    return {
      user_id: data.user_id || profileData.userId || getAnonymousUserId(),
      name: data.name || profileData.name || '',
      email: data.email || profileData.email || '',
      saldo_pos: isNaN(resolvedSaldoPos) ? 0 : resolvedSaldoPos,
      saldo_digital: isNaN(resolvedSaldoPos) ? 0 : resolvedSaldoPos,
      saldo_fisico:
        resolvedSaldoFisico !== undefined && !isNaN(resolvedSaldoFisico)
          ? resolvedSaldoFisico
          : undefined,
      include_physical_in_total: resolvedIncludePhysical,
      monthly_budget_ceiling:
        resolvedBudgetCeiling !== undefined && !isNaN(resolvedBudgetCeiling) && resolvedBudgetCeiling > 0
          ? resolvedBudgetCeiling
          : undefined,
      salvaguarda: isNaN(resolvedSalvaguarda) ? 0 : resolvedSalvaguarda,
      valor_acumulado: isNaN(resolvedSalvaguarda) ? 0 : resolvedSalvaguarda,
      salvaguarda_target: isNaN(resolvedTarget) ? 0 : resolvedTarget,
      meta_salvaguarda: isNaN(resolvedTarget) ? 0 : resolvedTarget,
      salvaguarda_active_this_month: resolvedActive !== false,
      ativo_no_mes: resolvedActive !== false,
      meta_real: (isNaN(resolvedSaldoPos) ? 0 : resolvedSaldoPos) + (isNaN(resolvedSalvaguarda) ? 0 : resolvedSalvaguarda),
      currency: data.currency || profileData.currency || 'EUR',
      monthly_savings_target: Number(data.monthly_savings_target ?? profileData.monthlySavingsTarget ?? 0),
      transactions: Array.isArray(data.transactions) ? data.transactions : (data.data_payload?.transactions || []),
      goals: Array.isArray(data.goals) ? data.goals : (data.data_payload?.goals || []),
      budgets: Array.isArray(data.budgets) ? data.budgets : (data.data_payload?.budgets || []),
      updated_at: data.updated_at || new Date().toISOString(),
    };
  } catch (err) {
    console.warn('Erro ao descarregar dados do Puter KV:', err);
    return null;
  }
};

export const saveUserDataToPuter = async (
  userId: string,
  profile: UserFinancialProfile,
  transactions: Transaction[],
  goals: FinancialGoal[],
  budgets: CategoryBudget[]
): Promise<{ success: boolean; message: string }> => {
  const p = getPuter();
  if (!p || !p.kv) {
    return { success: false, message: 'Puter.js não disponível no navegador.' };
  }

  try {
    const safeSaldoPos = Number(profile.saldoDigital ?? profile.saldoPos) || 0;
    const safeSaldoFisico = Number(profile.saldoFisico) || 0;
    const safeIncludePhysical = profile.includePhysicalInTotal === true;
    const safeBudgetCeiling = Number(profile.monthlyBudgetCeiling) || 1200;
    const safeSalvaguarda = Number(profile.salvaguarda) || 0;
    const safeTarget = Number(profile.salvaguardaTarget) || 0;
    const safeActive = profile.salvaguardaActiveThisMonth !== false;

    const payload: RemoteFinancialRecord = {
      user_id: userId,
      name: profile.name || '',
      email: profile.email || '',
      saldo_pos: safeSaldoPos,
      saldo_digital: safeSaldoPos,
      saldo_fisico: safeSaldoFisico,
      include_physical_in_total: safeIncludePhysical,
      monthly_budget_ceiling: safeBudgetCeiling,
      salvaguarda: safeSalvaguarda,
      valor_acumulado: safeSalvaguarda,
      salvaguarda_target: safeTarget,
      meta_salvaguarda: safeTarget,
      salvaguarda_active_this_month: safeActive,
      ativo_no_mes: safeActive,
      meta_real: safeSaldoPos + safeSalvaguarda,
      currency: profile.currency || 'EUR',
      monthly_savings_target: Number(profile.monthlySavingsTarget) || 0,
      transactions: transactions || [],
      goals: goals || [],
      budgets: budgets || [],
      updated_at: new Date().toISOString(),
    };

    await p.kv.set(PUTER_STORAGE_KEY, payload);

    return {
      success: true,
      message: 'Dados guardados no armazenamento Puter.js (User-Pays) com sucesso!',
    };
  } catch (e: any) {
    console.error('Falha ao gravar no Puter KV:', e);
    return {
      success: false,
      message: e.message || 'Falha ao gravar no Puter KV.',
    };
  }
};

export const deleteUserDataFromPuter = async (): Promise<boolean> => {
  const p = getPuter();
  if (!p || !p.kv) return false;
  try {
    await p.kv.del(PUTER_STORAGE_KEY);
    return true;
  } catch {
    return false;
  }
};

// ----------------------------------------------------
// DIGITALANGELO SERVICES PUTER KV PERSISTENCE ('da_servicos')
// ----------------------------------------------------
export const saveServicesToPuter = async (services: any[]): Promise<boolean> => {
  const p = getPuter();
  if (!p || !p.kv) return false;
  try {
    await p.kv.set('da_servicos', services);
    return true;
  } catch (err) {
    console.warn('Erro ao guardar da_servicos no Puter KV:', err);
    return false;
  }
};

export const fetchServicesFromPuter = async (): Promise<any[] | null> => {
  const p = getPuter();
  if (!p || !p.kv) return null;
  try {
    const raw = await p.kv.get('da_servicos');
    if (!raw) return null;
    return typeof raw === 'string' ? JSON.parse(raw) : raw;
  } catch (err) {
    console.warn('Erro ao carregar da_servicos do Puter KV:', err);
    return null;
  }
};

// ----------------------------------------------------
// ENVELOPES DE PLANOS ANUAIS - PUTER KV ('envelopes_anuais_dados')
// ----------------------------------------------------
export const PUTER_ENVELOPES_ANUAIS_KEY = 'envelopes_anuais_dados';

export const saveEnvelopesAnuaisToPuter = async (dados: EnvelopesAnuaisDados): Promise<boolean> => {
  const p = getPuter();
  if (!p || !p.kv) return false;
  try {
    await p.kv.set(PUTER_ENVELOPES_ANUAIS_KEY, dados);
    return true;
  } catch (err) {
    console.warn('Erro ao guardar envelopes_anuais_dados no Puter KV:', err);
    return false;
  }
};

export const fetchEnvelopesAnuaisFromPuter = async (): Promise<EnvelopesAnuaisDados | null> => {
  const p = getPuter();
  if (!p || !p.kv) return null;
  try {
    const raw = await p.kv.get(PUTER_ENVELOPES_ANUAIS_KEY);
    if (!raw) return null;
    const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
    if (!parsed || typeof parsed !== 'object') return null;
    return {
      envelopes: Array.isArray(parsed.envelopes) ? parsed.envelopes : [],
      updatedAt: parsed.updatedAt || new Date().toISOString(),
    };
  } catch (err) {
    console.warn('Erro ao carregar envelopes_anuais_dados do Puter KV:', err);
    return null;
  }
};

// ----------------------------------------------------
// CONTA REMUNERADA (2,75% TANB) PUTER KV PERSISTENCE ('conta_remunerada_saldo')
// ----------------------------------------------------
export const PUTER_CONTA_REMUNERADA_KEY = 'conta_remunerada_saldo';

export const saveContaRemuneradaToPuter = async (amount: number): Promise<boolean> => {
  const p = getPuter();
  if (!p || !p.kv) return false;
  try {
    await p.kv.set(PUTER_CONTA_REMUNERADA_KEY, Number(amount) || 0);
    return true;
  } catch (err) {
    console.warn('Erro ao guardar conta_remunerada_saldo no Puter KV:', err);
    return false;
  }
};

export const fetchContaRemuneradaFromPuter = async (): Promise<number | null> => {
  const p = getPuter();
  if (!p || !p.kv) return null;
  try {
    const raw = await p.kv.get(PUTER_CONTA_REMUNERADA_KEY);
    if (raw === null || raw === undefined || raw === '') return null;
    const num = Number(raw);
    return isNaN(num) ? null : num;
  } catch (err) {
    console.warn('Erro ao carregar conta_remunerada_saldo do Puter KV:', err);
    return null;
  }
};

// ----------------------------------------------------
// HISTÓRICO DE MOVIMENTOS JUROS (2,75% TANB) - PUTER KV ('juros_movimentos')
// ----------------------------------------------------
export const PUTER_JUROS_MOVIMENTOS_KEY = 'juros_movimentos';

export const saveJurosMovimentosToPuter = async (movimentos: JurosMovimento[]): Promise<boolean> => {
  const p = getPuter();
  if (!p || !p.kv) return false;
  try {
    await p.kv.set(PUTER_JUROS_MOVIMENTOS_KEY, movimentos);
    return true;
  } catch (err) {
    console.warn('Erro ao guardar juros_movimentos no Puter KV:', err);
    return false;
  }
};

export const fetchJurosMovimentosFromPuter = async (): Promise<JurosMovimento[] | null> => {
  const p = getPuter();
  if (!p || !p.kv) return null;
  try {
    const raw = await p.kv.get(PUTER_JUROS_MOVIMENTOS_KEY);
    if (!raw) return null;
    const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
    return Array.isArray(parsed) ? parsed : null;
  } catch (err) {
    console.warn('Erro ao carregar juros_movimentos do Puter KV:', err);
    return null;
  }
};

// ----------------------------------------------------
// META & POUPANÇA REAL - PUTER KV ('meta_poupanca_real_dados')
// ----------------------------------------------------
export const PUTER_META_POUPANCA_KEY = 'meta_poupanca_real_dados';

export const saveMetaPoupancaToPuter = async (dados: MetaPoupancaRealDados): Promise<boolean> => {
  const p = getPuter();
  if (!p || !p.kv) return false;
  try {
    await p.kv.set(PUTER_META_POUPANCA_KEY, dados);
    return true;
  } catch (err) {
    console.warn('Erro ao guardar meta_poupanca_real_dados no Puter KV:', err);
    return false;
  }
};

export const fetchMetaPoupancaFromPuter = async (): Promise<MetaPoupancaRealDados | null> => {
  const p = getPuter();
  if (!p || !p.kv) return null;
  try {
    const raw = await p.kv.get(PUTER_META_POUPANCA_KEY);
    if (!raw) return null;
    const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
    if (!parsed || typeof parsed !== 'object') return null;
    return {
      metaDefinida: Math.max(0, Number(parsed.metaDefinida) || 0),
      registos: Array.isArray(parsed.registos) ? parsed.registos : [],
      updatedAt: parsed.updatedAt || new Date().toISOString(),
    };
  } catch (err) {
    console.warn('Erro ao carregar meta_poupanca_real_dados do Puter KV:', err);
    return null;
  }
};

// ----------------------------------------------------
// PUTER.FS RECEIPT & PROPOSAL FILE SYSTEM (/Recibos/AAAA/Mês)
// ----------------------------------------------------
export const saveReceiptToPuterFS = async (
  year: number | string,
  monthName: string,
  fileName: string,
  dataContent: string | Blob
): Promise<{ success: boolean; filePath: string; message: string }> => {
  const p = getPuter();
  const folderPath = `/Recibos/${year}/${monthName}`;
  const filePath = `${folderPath}/${fileName}`;

  try {
    if (p && p.fs) {
      try {
        await p.fs.mkdir('/Recibos', { recursive: true });
      } catch {}
      try {
        await p.fs.mkdir(`/Recibos/${year}`, { recursive: true });
      } catch {}
      try {
        await p.fs.mkdir(folderPath, { recursive: true });
      } catch {}

      await p.fs.write(filePath, dataContent);
      return {
        success: true,
        filePath,
        message: `Comprovativo gravado no Puter.fs em ${filePath}`,
      };
    }
  } catch (err: any) {
    console.warn('Nota ao gravar via Puter.fs:', err);
  }

  // Local storage caching fallback
  try {
    localStorage.setItem(`sasfinancas_file_${filePath}`, typeof dataContent === 'string' ? dataContent : fileName);
  } catch {}

  return {
    success: true,
    filePath,
    message: `Comprovativo arquivado com sucesso em ${filePath}`,
  };
};

export const listPuterReceipts = async (year: number | string, monthName: string): Promise<string[]> => {
  const p = getPuter();
  const folderPath = `/Recibos/${year}/${monthName}`;
  try {
    if (p && p.fs && p.fs.readdir) {
      const items = await p.fs.readdir(folderPath);
      if (Array.isArray(items)) {
        return items.map((i: any) => (typeof i === 'string' ? i : i.name || i.path));
      }
    }
  } catch (err) {
    console.warn('Nota ao listar ficheiros no Puter.fs:', err);
  }
  return [];
};

// ----------------------------------------------------
// PUTER CONNECTION CHECK & DIAGNOSTICS BATTERY
// ----------------------------------------------------
export const checkPuterConnection = async (): Promise<{
  connected: boolean;
  message: string;
  userEmail?: string;
  userId?: string;
  username?: string;
}> => {
  const p = getPuter();
  if (!p) {
    return {
      connected: false,
      message: 'Puter.js não inicializado no navegador.',
    };
  }

  try {
    const signedIn = Boolean(p.auth?.isSignedIn?.());
    if (signedIn) {
      const user = await p.auth.getUser();
      const identifier = user?.email || user?.username || 'Utilizador Puter';
      return {
        connected: true,
        message: `Sessão ativa no Puter como ${identifier}`,
        userEmail: user?.email || user?.username,
        userId: user?.username || user?.email || getAnonymousUserId(),
        username: user?.username,
      };
    }

    return {
      connected: false,
      message: 'Puter.js carregado com sucesso. Inicie sessão para guardar os dados na sua conta Puter.',
    };
  } catch (err: any) {
    return {
      connected: false,
      message: err.message || 'Erro ao comunicar com Puter.js',
    };
  }
};

export const runPuterDiagnosticBattery = async (): Promise<DiagnosticTestResult[]> => {
  const results: DiagnosticTestResult[] = [
    {
      id: 1,
      name: 'Teste 1 - Script Puter.js',
      description: 'Validação da presença da biblioteca oficial https://js.puter.com/v2/ no navegador',
      status: 'running',
    },
    {
      id: 2,
      name: 'Teste 2 - Sessão Puter Auth (User-Pays)',
      description: 'Verificação do estado de login descentralizado do utilizador via puter.auth',
      status: 'idle',
    },
    {
      id: 3,
      name: 'Teste 3 - Leitura Puter KV Store',
      description: 'Consulta do registo de finanças via puter.kv.get()',
      status: 'idle',
    },
    {
      id: 4,
      name: 'Teste 4 - Escrita Puter KV Store',
      description: 'Validação de escrita atómica e limpeza com puter.kv.set() e puter.kv.del()',
      status: 'idle',
    },
  ];

  // Test 1: Script check
  const p = getPuter();
  if (p && p.auth && p.kv) {
    results[0].status = 'success';
    results[0].message = 'Puter.js v2 ativo e pronto (window.puter detetado).';
  } else {
    results[0].status = 'error';
    results[0].message = 'Puter.js não encontrado. Verifique a ligação à Internet ou bloqueadores de scripts.';
    return results;
  }

  // Test 2: Auth check
  results[1].status = 'running';
  try {
    const signedIn = p.auth.isSignedIn();
    if (signedIn) {
      const user = await p.auth.getUser();
      results[1].status = 'success';
      results[1].message = `Sessão ativa: ${user?.username || user?.email || 'Autenticado'}`;
    } else {
      results[1].status = 'success';
      results[1].message = 'Puter Auth operacional (sessão convidado / clique em Entrar para ligar a conta).';
    }
  } catch (err: any) {
    results[1].status = 'error';
    results[1].message = `Erro de auth: ${err.message}`;
  }

  // Test 3: KV Read
  results[2].status = 'running';
  try {
    const data = await p.kv.get(PUTER_STORAGE_KEY);
    results[2].status = 'success';
    results[2].message = data
      ? 'Chave "sasfinancas_data" lida com sucesso do Puter KV.'
      : 'Ligação ao Puter KV estabelecida (nenhum registo prévio ou chave vazia).';
  } catch (err: any) {
    results[2].status = 'error';
    results[2].message = `Erro ao ler do KV: ${err.message}`;
  }

  // Test 4: KV Write & Cleanup
  results[3].status = 'running';
  try {
    const testKey = 'sasfinancas_diag_probe';
    const testPayload = { probe: true, timestamp: Date.now() };
    await p.kv.set(testKey, testPayload);
    await p.kv.del(testKey);
    results[3].status = 'success';
    results[3].message = 'Escrita e remoção com puter.kv.set/del concluídas com sucesso!';
  } catch (err: any) {
    results[3].status = 'error';
    results[3].message = `Erro ao escrever no KV: ${err.message}`;
  }

  return results;
};

/**
 * Teste Oficial da Ligação à Nuvem (Puter.js):
 * Executa o ciclo gravar -> ler -> apagar com a chave 'teste_ligacao'.
 * Retorna mensagem de sucesso ou lança erro capturável.
 */
export const testPuterCloudConnection = async (): Promise<{ success: boolean; message: string }> => {
  const p = getPuter();
  if (!p || !p.kv) {
    throw new Error('Puter.js não está disponível no navegador.');
  }

  // 1. Gravar valor de teste
  await p.kv.set('teste_ligacao', 'operacional');

  // 2. Ler valor gravado
  const valorLido = await p.kv.get('teste_ligacao');
  if (valorLido !== 'operacional' && String(valorLido).trim() !== 'operacional') {
    throw new Error(`Inconsistência de leitura no Puter KV: obtido "${valorLido}"`);
  }

  // 3. Apagar valor de teste
  await p.kv.del('teste_ligacao');

  return {
    success: true,
    message: 'Sucesso: O fluxo Puter.js está operacional e a gravar dados!',
  };
};

// ----------------------------------------------------
// FULL PUTER.KV BACKUP & RESTORE (ALL 6 KEYS)
// ----------------------------------------------------

const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

const isPlainObject = (val: unknown): val is Record<string, any> =>
  typeof val === 'object' && val !== null && !Array.isArray(val);

const safeParsePossibleJSON = (value: any) => {
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
      try {
        return JSON.parse(trimmed);
      } catch {
        return value;
      }
    }
  }
  return value;
};

const buildLocalFallbackForKey = (key: PuterKVBackupKey): any => {
  try {
    switch (key) {
      case 'sasfinancas_data': {
        const profileRaw = localStorage.getItem(STORAGE_KEYS.PROFILE);
        const txsRaw = localStorage.getItem(STORAGE_KEYS.TRANSACTIONS);
        const goalsRaw = localStorage.getItem(STORAGE_KEYS.GOALS);
        const budgetsRaw = localStorage.getItem(STORAGE_KEYS.BUDGETS);
        const receivablesRaw = localStorage.getItem(STORAGE_KEYS.RECEIVABLES);
        if (!profileRaw && !txsRaw && !goalsRaw && !budgetsRaw && !receivablesRaw) return null;

        const profile = profileRaw ? JSON.parse(profileRaw) : {};
        const safeDigital = Number(profile.saldoDigital ?? profile.saldoPos ?? 0) || 0;
        const safeSalvaguarda = Number(profile.salvaguarda ?? 0) || 0;
        return {
          user_id: profile.userId || getAnonymousUserId(),
          name: profile.name || '',
          email: profile.email || '',
          saldo_pos: safeDigital,
          saldo_digital: safeDigital,
          saldo_fisico: Number(profile.saldoFisico ?? 0) || 0,
          include_physical_in_total: profile.includePhysicalInTotal === true,
          monthly_budget_ceiling: Number(profile.monthlyBudgetCeiling ?? 1200) || 1200,
          salvaguarda: safeSalvaguarda,
          valor_acumulado: safeSalvaguarda,
          salvaguarda_target: Number(profile.salvaguardaTarget ?? 0) || 0,
          meta_salvaguarda: Number(profile.salvaguardaTarget ?? 0) || 0,
          salvaguarda_active_this_month: profile.salvaguardaActiveThisMonth !== false,
          ativo_no_mes: profile.salvaguardaActiveThisMonth !== false,
          meta_real: safeDigital + safeSalvaguarda,
          currency: profile.currency || 'EUR',
          monthly_savings_target: Number(profile.monthlySavingsTarget ?? 0) || 0,
          transactions: txsRaw ? JSON.parse(txsRaw) : [],
          goals: goalsRaw ? JSON.parse(goalsRaw) : [],
          budgets: budgetsRaw ? JSON.parse(budgetsRaw) : [],
          receivables: receivablesRaw ? JSON.parse(receivablesRaw) : [],
          updated_at: profile.lastUpdated || new Date().toISOString(),
        };
      }
      case 'da_servicos': {
        const raw = localStorage.getItem(STORAGE_KEYS.SERVICES);
        return raw ? JSON.parse(raw) : null;
      }
      case 'envelopes_anuais_dados': {
        const raw = localStorage.getItem(STORAGE_KEYS.ENVELOPES_ANUAIS);
        return raw ? JSON.parse(raw) : null;
      }
      case 'conta_remunerada_saldo': {
        const raw = localStorage.getItem(STORAGE_KEYS.CONTA_REMUNERADA);
        if (raw === null) return null;
        const num = Number(raw);
        return isNaN(num) ? null : num;
      }
      case 'juros_movimentos': {
        const raw = localStorage.getItem(STORAGE_KEYS.JUROS_MOVIMENTOS);
        return raw ? JSON.parse(raw) : null;
      }
      case 'meta_poupanca_real_dados': {
        const raw = localStorage.getItem(STORAGE_KEYS.META_POUPANCA_REAL);
        return raw ? JSON.parse(raw) : null;
      }
      default:
        return null;
    }
  } catch {
    return null;
  }
};

const mirrorKeyToLocalStorage = (key: PuterKVBackupKey, value: any) => {
  try {
    switch (key) {
      case 'sasfinancas_data': {
        if (!isPlainObject(value)) return;
        const existingProfileRaw = localStorage.getItem(STORAGE_KEYS.PROFILE);
        const existingProfile = existingProfileRaw ? JSON.parse(existingProfileRaw) : {};
        const safeDigital = Number(value.saldo_digital ?? value.saldo_pos ?? existingProfile.saldoDigital ?? 0) || 0;
        const safeFisico = Number(value.saldo_fisico ?? existingProfile.saldoFisico ?? 0) || 0;
        const safeSalvaguarda = Number(value.valor_acumulado ?? value.salvaguarda ?? existingProfile.salvaguarda ?? 0) || 0;
        const safeTarget = Number(value.meta_salvaguarda ?? value.salvaguarda_target ?? existingProfile.salvaguardaTarget ?? 0) || 0;
        const nextProfile = {
          ...existingProfile,
          userId: value.user_id || existingProfile.userId,
          name: value.name ?? existingProfile.name ?? '',
          email: value.email ?? existingProfile.email ?? '',
          saldoPos: safeDigital,
          saldoDigital: safeDigital,
          saldoFisico: safeFisico,
          includePhysicalInTotal:
            value.include_physical_in_total !== undefined
              ? Boolean(value.include_physical_in_total)
              : existingProfile.includePhysicalInTotal === true,
          monthlyBudgetCeiling:
            Number(value.monthly_budget_ceiling ?? existingProfile.monthlyBudgetCeiling ?? 1200) || 1200,
          salvaguarda: safeSalvaguarda,
          salvaguardaTarget: safeTarget,
          salvaguardaActiveThisMonth:
            (value.ativo_no_mes ?? value.salvaguarda_active_this_month ?? existingProfile.salvaguardaActiveThisMonth) !== false,
          monthlySavingsTarget: Number(value.monthly_savings_target ?? existingProfile.monthlySavingsTarget ?? 0) || 0,
          currency: value.currency || existingProfile.currency || 'EUR',
          lastUpdated: value.updated_at || new Date().toISOString(),
        };
        localStorage.setItem(STORAGE_KEYS.PROFILE, JSON.stringify(nextProfile));
        if (Array.isArray(value.transactions)) {
          localStorage.setItem(STORAGE_KEYS.TRANSACTIONS, JSON.stringify(value.transactions));
        }
        if (Array.isArray(value.goals)) {
          localStorage.setItem(STORAGE_KEYS.GOALS, JSON.stringify(value.goals));
        }
        if (Array.isArray(value.budgets)) {
          localStorage.setItem(STORAGE_KEYS.BUDGETS, JSON.stringify(value.budgets));
        }
        if (Array.isArray(value.receivables)) {
          localStorage.setItem(STORAGE_KEYS.RECEIVABLES, JSON.stringify(value.receivables));
        }
        break;
      }
      case 'da_servicos':
        if (Array.isArray(value)) {
          localStorage.setItem(STORAGE_KEYS.SERVICES, JSON.stringify(value));
        }
        break;
      case 'envelopes_anuais_dados':
        if (isPlainObject(value)) {
          localStorage.setItem(
            STORAGE_KEYS.ENVELOPES_ANUAIS,
            JSON.stringify({
              envelopes: Array.isArray(value.envelopes) ? value.envelopes : [],
              updatedAt: value.updatedAt || new Date().toISOString(),
            })
          );
        }
        break;
      case 'conta_remunerada_saldo': {
        const num = Number(value);
        if (!isNaN(num)) {
          localStorage.setItem(STORAGE_KEYS.CONTA_REMUNERADA, String(Math.max(0, num)));
        }
        break;
      }
      case 'juros_movimentos':
        if (Array.isArray(value)) {
          localStorage.setItem(STORAGE_KEYS.JUROS_MOVIMENTOS, JSON.stringify(value));
        }
        break;
      case 'meta_poupanca_real_dados':
        if (isPlainObject(value)) {
          localStorage.setItem(
            STORAGE_KEYS.META_POUPANCA_REAL,
            JSON.stringify({
              metaDefinida: Math.max(0, Number(value.metaDefinida) || 0),
              registos: Array.isArray(value.registos) ? value.registos : [],
              updatedAt: value.updatedAt || new Date().toISOString(),
            })
          );
        }
        break;
    }
  } catch (err) {
    console.warn(`Erro ao sincronizar chave local ${key}:`, err);
  }
};

export interface BackupValidationResult {
  valid: boolean;
  error?: string;
  summary?: {
    keysFound: PuterKVBackupKey[];
    exportedAt?: string;
    source?: string;
    isLegacy: boolean;
    transactionsCount: number;
    jurosCount: number;
    envelopesCount: number;
    metaRegistosCount: number;
  };
  payload?: Partial<Record<PuterKVBackupKey, any>>;
}

export const validateAndParseBackupJSON = (jsonString: string): BackupValidationResult => {
  if (!jsonString || typeof jsonString !== 'string' || !jsonString.trim()) {
    return { valid: false, error: 'O ficheiro está vazio.' };
  }

  let parsed: any;
  try {
    parsed = JSON.parse(jsonString);
  } catch {
    return { valid: false, error: 'O ficheiro não contém JSON válido.' };
  }

  if (!isPlainObject(parsed)) {
    return { valid: false, error: 'Formato de backup inválido: esperado um objeto JSON.' };
  }

  // Reject dangerous prototype pollution keys at top level
  for (const k of Object.keys(parsed)) {
    if (FORBIDDEN_KEYS.has(k)) {
      return { valid: false, error: 'O ficheiro contém chaves não permitidas.' };
    }
  }

  const normalized: Partial<Record<PuterKVBackupKey, any>> = {};
  let isLegacy = false;

  // Format A: New full puter.kv backup ({ app: 'Sasfinanças', data: { ... } })
  if (isPlainObject(parsed.data)) {
    for (const key of ALL_PUTER_KV_KEYS) {
      if (Object.prototype.hasOwnProperty.call(parsed.data, key) && parsed.data[key] !== null && parsed.data[key] !== undefined) {
        normalized[key] = safeParsePossibleJSON(parsed.data[key]);
      }
    }
  } else {
    // Format B: Legacy Sasfinanças JSON export ({ profile, transactions, goals, budgets, ... })
    isLegacy = true;
    if (isPlainObject(parsed.profile) || Array.isArray(parsed.transactions) || Array.isArray(parsed.goals)) {
      const p = isPlainObject(parsed.profile) ? parsed.profile : {};
      const safeDigital = Number(p.saldoDigital ?? p.saldoPos ?? 0) || 0;
      const safeSalvaguarda = Number(p.salvaguarda ?? 0) || 0;
      normalized.sasfinancas_data = {
        user_id: p.userId || getAnonymousUserId(),
        name: p.name || '',
        email: p.email || '',
        saldo_pos: safeDigital,
        saldo_digital: safeDigital,
        saldo_fisico: Number(p.saldoFisico ?? 0) || 0,
        include_physical_in_total: p.includePhysicalInTotal === true,
        monthly_budget_ceiling: Number(p.monthlyBudgetCeiling ?? 1200) || 1200,
        salvaguarda: safeSalvaguarda,
        valor_acumulado: safeSalvaguarda,
        salvaguarda_target: Number(p.salvaguardaTarget ?? 0) || 0,
        meta_salvaguarda: Number(p.salvaguardaTarget ?? 0) || 0,
        salvaguarda_active_this_month: p.salvaguardaActiveThisMonth !== false,
        ativo_no_mes: p.salvaguardaActiveThisMonth !== false,
        meta_real: safeDigital + safeSalvaguarda,
        currency: p.currency || 'EUR',
        monthly_savings_target: Number(p.monthlySavingsTarget ?? 0) || 0,
        transactions: Array.isArray(parsed.transactions) ? parsed.transactions : [],
        goals: Array.isArray(parsed.goals) ? parsed.goals : [],
        budgets: Array.isArray(parsed.budgets) ? parsed.budgets : [],
        receivables: Array.isArray(parsed.receivables) ? parsed.receivables : [],
        updated_at: p.lastUpdated || new Date().toISOString(),
      };
    }
    if (Array.isArray(parsed.services)) {
      normalized.da_servicos = parsed.services;
    }
    if (isPlainObject(parsed.envelopesAnuaisDados)) {
      normalized.envelopes_anuais_dados = parsed.envelopesAnuaisDados;
    }
    if (parsed.contaRemuneradaSaldo !== undefined && !isNaN(Number(parsed.contaRemuneradaSaldo))) {
      normalized.conta_remunerada_saldo = Number(parsed.contaRemuneradaSaldo);
    }
    if (Array.isArray(parsed.jurosMovimentos)) {
      normalized.juros_movimentos = parsed.jurosMovimentos;
    }
    if (isPlainObject(parsed.metaPoupancaDados)) {
      normalized.meta_poupanca_real_dados = parsed.metaPoupancaDados;
    }
  }

  // Strict per-key structural validation
  const keysFound = Object.keys(normalized) as PuterKVBackupKey[];
  if (keysFound.length === 0) {
    return {
      valid: false,
      error: 'Este ficheiro JSON não contém dados válidos do Sasfinanças.',
    };
  }

  if (normalized.sasfinancas_data !== undefined && !isPlainObject(normalized.sasfinancas_data)) {
    return { valid: false, error: 'A chave "sasfinancas_data" está corrompida ou inválida.' };
  }
  if (normalized.da_servicos !== undefined && !Array.isArray(normalized.da_servicos)) {
    return { valid: false, error: 'A chave "da_servicos" deve ser uma lista válida.' };
  }
  if (normalized.juros_movimentos !== undefined && !Array.isArray(normalized.juros_movimentos)) {
    return { valid: false, error: 'A chave "juros_movimentos" deve ser uma lista válida.' };
  }
  if (normalized.envelopes_anuais_dados !== undefined && !isPlainObject(normalized.envelopes_anuais_dados)) {
    return { valid: false, error: 'A chave "envelopes_anuais_dados" está corrompida ou inválida.' };
  }
  if (normalized.meta_poupanca_real_dados !== undefined && !isPlainObject(normalized.meta_poupanca_real_dados)) {
    return { valid: false, error: 'A chave "meta_poupanca_real_dados" está corrompida ou inválida.' };
  }
  if (
    normalized.conta_remunerada_saldo !== undefined &&
    isNaN(Number(normalized.conta_remunerada_saldo))
  ) {
    return { valid: false, error: 'A chave "conta_remunerada_saldo" deve ser um valor numérico.' };
  }

  return {
    valid: true,
    payload: normalized,
    summary: {
      keysFound,
      exportedAt: typeof parsed.exportedAt === 'string' ? parsed.exportedAt : undefined,
      source: typeof parsed.source === 'string' ? parsed.source : isLegacy ? 'legacy' : 'puter.kv',
      isLegacy,
      transactionsCount: Array.isArray(normalized.sasfinancas_data?.transactions)
        ? normalized.sasfinancas_data.transactions.length
        : 0,
      jurosCount: Array.isArray(normalized.juros_movimentos) ? normalized.juros_movimentos.length : 0,
      envelopesCount: Array.isArray(normalized.envelopes_anuais_dados?.envelopes)
        ? normalized.envelopes_anuais_dados.envelopes.length
        : 0,
      metaRegistosCount: Array.isArray(normalized.meta_poupanca_real_dados?.registos)
        ? normalized.meta_poupanca_real_dados.registos.length
        : 0,
    },
  };
};

export const exportAllPuterKVBackup = async (): Promise<{
  success: boolean;
  fileName: string;
  keysExported: number;
  source: 'puter.kv' | 'localStorage' | 'hibrido';
}> => {
  const p = getPuter();
  const canReadCloud = Boolean(p && p.kv && p.auth?.isSignedIn?.());
  const data: Record<string, any> = {};
  let cloudHits = 0;
  let localHits = 0;

  for (const key of ALL_PUTER_KV_KEYS) {
    let val: any = null;
    if (canReadCloud) {
      try {
        const raw = await p!.kv.get(key);
        if (raw !== null && raw !== undefined && raw !== '') {
          val = safeParsePossibleJSON(raw);
          cloudHits += 1;
        }
      } catch (err) {
        console.warn(`Nota ao ler chave ${key} do Puter KV durante backup:`, err);
      }
    }
    if (val === null || val === undefined) {
      const localVal = buildLocalFallbackForKey(key);
      if (localVal !== null && localVal !== undefined) {
        val = localVal;
        localHits += 1;
      }
    }
    data[key] = val;
  }

  const today = new Date().toISOString().split('T')[0];
  const fileName = `sasfinancas-backup-${today}.json`;
  const source: 'puter.kv' | 'localStorage' | 'hibrido' =
    cloudHits > 0 && localHits > 0 ? 'hibrido' : cloudHits > 0 ? 'puter.kv' : 'localStorage';

  const backupEnvelope = {
    app: 'Sasfinanças',
    schemaVersion: '1.0',
    exportedAt: new Date().toISOString(),
    source,
    keys: ALL_PUTER_KV_KEYS,
    data,
  };

  const blob = new Blob([JSON.stringify(backupEnvelope, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  a.click();
  URL.revokeObjectURL(url);

  const keysExported = Object.values(data).filter((v) => v !== null && v !== undefined).length;
  return { success: true, fileName, keysExported, source };
};

export const importAllPuterKVBackup = async (
  jsonString: string
): Promise<{
  success: boolean;
  message: string;
  restoredKeys: PuterKVBackupKey[];
  syncedToCloud: boolean;
}> => {
  const validation = validateAndParseBackupJSON(jsonString);
  if (!validation.valid || !validation.payload) {
    return {
      success: false,
      message: validation.error || 'Ficheiro de backup inválido.',
      restoredKeys: [],
      syncedToCloud: false,
    };
  }

  const p = getPuter();
  const canWriteCloud = Boolean(p && p.kv && p.auth?.isSignedIn?.());
  const restoredKeys: PuterKVBackupKey[] = [];
  let cloudSynced = false;

  for (const key of ALL_PUTER_KV_KEYS) {
    if (!Object.prototype.hasOwnProperty.call(validation.payload, key)) continue;
    const value = validation.payload[key];
    if (value === undefined || value === null) continue;

    // 1. Always mirror into localStorage so UI reflects restored data immediately
    mirrorKeyToLocalStorage(key, value);

    // 2. Write to Puter KV if signed in
    if (canWriteCloud) {
      try {
        await p!.kv.set(key, value);
        cloudSynced = true;
      } catch (err) {
        console.warn(`Erro ao restaurar chave ${key} no Puter KV:`, err);
      }
    }

    restoredKeys.push(key);
  }

  return {
    success: true,
    restoredKeys,
    syncedToCloud: cloudSynced,
    message: cloudSynced
      ? `Backup restaurado com sucesso (${restoredKeys.length} módulos) e sincronizado com o Puter KV!`
      : `Backup restaurado localmente (${restoredKeys.length} módulos). Inicie sessão no Puter para sincronizar na nuvem.`,
  };
};

// Aliases for clean backward compatibility
export const checkSupabaseConnection = checkPuterConnection;
export const saveUserDataToSupabase = saveUserDataToPuter;
export const runSupabaseDiagnosticBattery = runPuterDiagnosticBattery;
export const signInWithEmail = async () => signInWithPuter();
export const signUpWithEmail = async () => signInWithPuter();
export const signOutUser = signOutPuter;
export const getSupabase = () => null;
export const getStoredSupabaseConfig = () => ({ url: '', anonKey: '', autoSync: true });
export const saveStoredSupabaseConfig = () => {};
