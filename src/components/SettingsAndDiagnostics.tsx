import React, { useState, useRef, memo } from 'react';
import {
  Play,
  CheckCircle2,
  XCircle,
  RefreshCw,
  Database,
  Cloud,
  User,
  Download,
  Upload,
  RotateCcw,
  Code2,
  Copy,
  Check,
  LogIn,
  LogOut,
  Layers,
  AlertTriangle,
} from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import {
  runPuterDiagnosticBattery,
  exportAllPuterKVBackup,
  validateAndParseBackupJSON,
  importAllPuterKVBackup,
  formatPuterAuthError,
  BackupValidationResult,
} from '../lib/puterClient';
import { DiagnosticTestResult, CurrencyCode } from '../types/finance';
import { CURRENCY_CONFIGS } from '../lib/storage';

const PUTER_ARCHITECTURE_DOC = `// ==============================================================================
// SASFINANÇAS - ESQUEMA E ARQUITETURA PUTER.JS KEY-VALUE STORE (USER-PAYS)
// Alojamento de dados descentralizado, sem backend central nem chaves de servidor
// ==============================================================================

// 1. TODAS AS 6 CHAVES PERSISTIDAS NO PUTER KV:
// - 'sasfinancas_data'         : Perfil, saldos digital/físico, salvaguarda, transações, metas, orçamentos
// - 'da_servicos'              : Catálogo de serviços DigitalAngelo
// - 'envelopes_anuais_dados'   : Envelopes de Planos Anuais
// - 'conta_remunerada_saldo'   : Saldo espelho acumulado na conta remunerada (2,75%)
// - 'juros_movimentos'         : Histórico de depósitos e juros reais recebidos (2,75%)
// - 'meta_poupanca_real_dados' : Meta & Poupança Real (objetivo e movimentos)

// 2. OPERAÇÕES OFICIAIS PUTER.JS KV STORE:
await puter.kv.set('sasfinancas_data', payload);
const data = await puter.kv.get('sasfinancas_data');
await puter.kv.del('sasfinancas_data');
const keys = await puter.kv.list();

// 3. AUTENTICAÇÃO USER-PAYS:
await puter.auth.signIn();
await puter.auth.getUser();
puter.auth.isSignedIn();
puter.auth.signOut();`;

export const SettingsAndDiagnosticsComponent: React.FC = () => {
  const {
    profile,
    updateProfile,
    cloudState,
    checkCloudAuth,
    syncWithCloud,
    loginWithPuter,
    logout,
    resetToCleanState,
  } = useFinance();

  // Diagnostics test state
  const [isRunningTests, setIsRunningTests] = useState(false);
  const [testResults, setTestResults] = useState<DiagnosticTestResult[]>([
    {
      id: 1,
      name: 'Teste 1 - Validação do SDK Puter.js',
      description: 'Verificação do carregamento global de window.puter via CDN oficial',
      status: 'idle',
    },
    {
      id: 2,
      name: 'Teste 2 - Sessão & Conectividade Auth',
      description: 'Validação da sessão do utilizador com puter.auth.getUser() e latência',
      status: 'idle',
    },
    {
      id: 3,
      name: 'Teste 3 - Teste de Leitura (puter.kv.get)',
      description: 'Consulta direta à chave sasfinancas_data no Key-Value Store descentralizado',
      status: 'idle',
    },
    {
      id: 4,
      name: 'Teste 4 - Teste de Escrita (puter.kv.set)',
      description: 'Gravação e persistência direta de dados financeiros no Puter KV Store',
      status: 'idle',
    },
  ]);

  // Profile Form state
  const [name, setName] = useState(profile.name);
  const [email, setEmail] = useState(profile.email);
  const [currency, setCurrency] = useState<CurrencyCode>(profile.currency);
  const [savingsTarget, setSavingsTarget] = useState(profile.monthlySavingsTarget.toString());
  const [profileSaved, setProfileSaved] = useState(false);

  // Puter state and actions
  const [syncFeedback, setSyncFeedback] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);
  const [showCodeViewer, setShowCodeViewer] = useState(false);
  const [isTestingProbe, setIsTestingProbe] = useState(false);
  const [probeFeedback, setProbeFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [authFeedback, setAuthFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Full Backup / Restore state
  const backupFileInputRef = useRef<HTMLInputElement>(null);
  const [isExportingBackup, setIsExportingBackup] = useState(false);
  const [isImportingBackup, setIsImportingBackup] = useState(false);
  const [pendingBackup, setPendingBackup] = useState<{
    fileName: string;
    rawJson: string;
    summary: NonNullable<BackupValidationResult['summary']>;
  } | null>(null);
  const [backupFeedback, setBackupFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [confirmingReset, setConfirmingReset] = useState(false);

  const handlePuterSignIn = () => {
    const puterAuth = window.puter?.auth;
    if (!puterAuth || typeof puterAuth.signIn !== 'function') {
      const msg =
        'O script do Puter.js (https://js.puter.com/v2/) não carregou no navegador. Verifique a ligação à Internet ou bloqueadores de scripts e recarregue a página.';
      console.error('[Puter Auth Error] SDK missing:', { puter: window.puter });
      setAuthFeedback({ type: 'error', message: msg });
      return;
    }

    // Invocação imediata e síncrona no clique para preservar a permissão de gesto do utilizador
    let signInPromise: Promise<any>;
    try {
      signInPromise = window.puter!.auth.signIn();
    } catch (syncErr: any) {
      console.error('[Puter Auth Error]', syncErr);
      setAuthFeedback({ type: 'error', message: formatPuterAuthError(syncErr) });
      return;
    }

    setAuthFeedback(null);

    Promise.resolve(signInPromise)
      .then(async (user) => {
        if (user) {
          await loginWithPuter(user);
          setAuthFeedback({
            type: 'success',
            message: `Sessão iniciada com sucesso como @${user.username || user.email || 'Utilizador'}!`,
          });
        } else {
          setAuthFeedback({
            type: 'error',
            message: 'A autenticação Puter não devolveu um utilizador (janela fechada ou cancelada).',
          });
        }
      })
      .catch((err: any) => {
        console.error('[Puter Auth Error]', err);
        setAuthFeedback({
          type: 'error',
          message: formatPuterAuthError(err),
        });
      });
  };

  const handleExportFullBackup = async () => {
    setIsExportingBackup(true);
    setBackupFeedback(null);
    try {
      const res = await exportAllPuterKVBackup();
      setBackupFeedback({
        type: 'success',
        message: `Backup exportado com sucesso: "${res.fileName}" (${res.keysExported} módulos incluídos, origem: ${res.source}).`,
      });
    } catch (err: any) {
      setBackupFeedback({
        type: 'error',
        message: err?.message || 'Não foi possível gerar o backup JSON.',
      });
    } finally {
      setIsExportingBackup(false);
    }
  };

  const handleBackupFileSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBackupFeedback(null);
    setPendingBackup(null);

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = typeof event.target?.result === 'string' ? event.target.result : '';
      const validation = validateAndParseBackupJSON(content);
      if (!validation.valid || !validation.summary) {
        setBackupFeedback({
          type: 'error',
          message: validation.error || 'O ficheiro selecionado não é um backup válido do Sasfinanças.',
        });
        return;
      }
      setPendingBackup({
        fileName: file.name,
        rawJson: content,
        summary: validation.summary,
      });
    };
    reader.onerror = () => {
      setBackupFeedback({
        type: 'error',
        message: 'Não foi possível ler o ficheiro selecionado.',
      });
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleConfirmRestoreBackup = async () => {
    if (!pendingBackup) return;
    setIsImportingBackup(true);
    setBackupFeedback(null);
    try {
      const res = await importAllPuterKVBackup(pendingBackup.rawJson);
      if (!res.success) {
        setBackupFeedback({ type: 'error', message: res.message });
        return;
      }
      setPendingBackup(null);
      setBackupFeedback({
        type: 'success',
        message: `${res.message} A atualizar a aplicação...`,
      });
      setTimeout(() => {
        window.location.reload();
      }, 900);
    } catch (err: any) {
      setBackupFeedback({
        type: 'error',
        message: err?.message || 'Erro inesperado ao restaurar o backup.',
      });
    } finally {
      setIsImportingBackup(false);
    }
  };

  // Teste Oficial da Ligação à Nuvem (Puter): ciclo gravar -> ler -> apagar
  const handleTestPuterCloudProbe = async () => {
    setIsTestingProbe(true);
    setProbeFeedback(null);

    try {
      const p = (window as any).puter;
      if (!p || !p.kv) {
        throw new Error('Puter.js não se encontra disponível no navegador.');
      }

      // 1. Gravar valor de teste
      await p.kv.set('teste_ligacao', 'operacional');

      // 2. Ler valor de teste
      const valorLido = await p.kv.get('teste_ligacao');
      if (valorLido !== 'operacional' && String(valorLido).trim() !== 'operacional') {
        throw new Error(`Inconsistência de leitura: obtido "${valorLido}"`);
      }

      // 3. Apagar valor de teste
      await p.kv.del('teste_ligacao');

      setProbeFeedback({
        type: 'success',
        message: 'Sucesso: O fluxo Puter.js está operacional e a gravar dados!',
      });
    } catch (err: any) {
      console.error('Erro ao testar fluxo Puter:', err);
      setProbeFeedback({
        type: 'error',
        message: `Erro: ${err?.message || err || 'Falha na comunicação com o Puter KV'}`,
      });
    } finally {
      setIsTestingProbe(false);
    }
  };

  // Execute the 4-stage test battery
  const handleRunBattery = async () => {
    setIsRunningTests(true);
    setTestResults((prev) => prev.map((t) => ({ ...t, status: 'running', message: 'A executar teste...' })));

    try {
      const results = await runPuterDiagnosticBattery();
      setTestResults(results);
      await checkCloudAuth();
    } catch (e: any) {
      console.error('Error running test battery', e);
    } finally {
      setIsRunningTests(false);
    }
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    updateProfile({
      name: name.trim(),
      email: email.trim(),
      currency,
      monthlySavingsTarget: parseFloat(savingsTarget) || 0,
    });
    setProfileSaved(true);
    setTimeout(() => setProfileSaved(false), 2000);
  };

  const handleCloudSync = async () => {
    setSyncFeedback('A sincronizar com o Puter KV Store...');
    const res = await syncWithCloud();
    setSyncFeedback(res.message);
    setTimeout(() => setSyncFeedback(null), 3000);
  };

  const handleCopyCode = () => {
    navigator.clipboard.writeText(PUTER_ARCHITECTURE_DOC);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2500);
  };

  return (
    <div className="space-y-6 transform-gpu">
      {/* 1. SECÇÃO DEDICADA: DIAGNÓSTICO E TESTES DO PUTER.JS */}
      <div className="rounded-3xl glass-panel-glow p-4 sm:p-7 border-cyan-500/30">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-cyan-500/20 pb-5">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-cyan-500/15 border border-cyan-500/40 text-cyan-400 shadow-lg shadow-cyan-500/25 shrink-0">
              <Database className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-bold text-white">Diagnóstico e Testes do Puter.js</h2>
                <span className="rounded-md bg-cyan-500/20 px-2 py-0.5 text-[10px] font-bold text-cyan-300 border border-cyan-500/30">
                  4 TESTES ATIVOS
                </span>
              </div>
              <p className="text-xs text-slate-300">
                Validação em tempo real do SDK, Auth, leitura (KV GET) e escrita (KV SET)
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleTestPuterCloudProbe}
              disabled={isTestingProbe}
              className="flex items-center gap-1.5 rounded-2xl border border-cyan-500/40 bg-slate-900/90 hover:bg-cyan-950/40 px-4 py-3 min-h-[44px] text-xs font-bold text-cyan-300 hover:text-white transition active:scale-95 disabled:opacity-50 touch-manipulation shadow-md"
              title="Testar fluxo gravar -> ler -> apagar na chave teste_ligacao"
            >
              <CheckCircle2 className={`w-4 h-4 text-cyan-400 ${isTestingProbe ? 'animate-spin' : ''}`} />
              <span>{isTestingProbe ? 'A Testar Fluxo...' : 'Testar Ligação à Nuvem (Puter)'}</span>
            </button>

            <button
              onClick={handleRunBattery}
              disabled={isRunningTests}
              className="w-full sm:w-auto flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-cyan-500 via-blue-600 to-indigo-600 px-5 py-3 min-h-[44px] text-xs font-extrabold text-white shadow-xl shadow-cyan-500/30 hover:from-cyan-400 hover:to-blue-500 transition-transform active:scale-95 disabled:opacity-50 touch-manipulation"
            >
              <Play className={`w-4 h-4 fill-white ${isRunningTests ? 'animate-spin' : ''}`} />
              <span>{isRunningTests ? 'A Testar Bateria...' : 'Executar Bateria de Testes'}</span>
            </button>
          </div>
        </div>

        {/* Feedback Direto do Teste de Ligação (Puter Probe) */}
        {probeFeedback && (
          <div
            className={`mt-4 flex items-start gap-3 rounded-2xl p-4 text-xs animate-fadeIn ${
              probeFeedback.type === 'success'
                ? 'bg-emerald-950/40 border border-emerald-500/40 text-emerald-200'
                : 'bg-rose-950/40 border border-rose-500/40 text-rose-200'
            }`}
          >
            {probeFeedback.type === 'success' ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
            ) : (
              <XCircle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
            )}
            <div className="flex-1 leading-relaxed font-semibold">
              {probeFeedback.message}
            </div>
            <button
              type="button"
              onClick={() => setProbeFeedback(null)}
              className="rounded-lg p-1 text-slate-400 hover:text-white transition"
              title="Fechar"
            >
              ✕
            </button>
          </div>
        )}

        {/* 4 Tests Visual Status Grid */}
        <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4">
          {testResults.map((t) => (
            <div
              key={t.id}
              className={`rounded-2xl p-4 border transition-all ${
                t.status === 'success'
                  ? 'border-emerald-500/40 bg-emerald-950/20 text-emerald-200'
                  : t.status === 'error'
                  ? 'border-rose-500/40 bg-rose-950/20 text-rose-200'
                  : t.status === 'running'
                  ? 'border-cyan-500/40 bg-cyan-950/20 text-cyan-200'
                  : 'border-slate-800 bg-slate-900/60 text-slate-300'
              }`}
            >
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-2.5">
                  {t.status === 'success' && <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />}
                  {t.status === 'error' && <XCircle className="w-5 h-5 text-rose-400 shrink-0" />}
                  {t.status === 'running' && <RefreshCw className="w-5 h-5 text-cyan-400 animate-spin shrink-0" />}
                  {t.status === 'idle' && <div className="h-5 w-5 rounded-full border border-slate-600 flex items-center justify-center text-[10px] text-slate-400 font-bold">{t.id}</div>}
                  <h4 className="text-xs font-bold text-white">{t.name}</h4>
                </div>

                {t.durationMs !== undefined && (
                  <span className="text-[10px] font-mono-numeric font-semibold text-slate-400">
                    {t.durationMs}ms
                  </span>
                )}
              </div>

              <p className="mt-2 text-[11px] text-slate-400">{t.description}</p>

              {t.message && (
                <div className="mt-2 text-xs font-medium font-mono-numeric rounded-xl bg-slate-950/60 p-2 border border-slate-800/80">
                  {t.message}
                </div>
              )}

              {t.details && (
                <p className="mt-1 text-[10px] text-slate-500 truncate">{t.details}</p>
              )}
            </div>
          ))}
        </div>

        {/* Cloud Sync Quick Action */}
        <div className="mt-5 flex flex-col sm:flex-row items-center justify-between gap-3 rounded-2xl bg-slate-900/70 p-4 border border-slate-800">
          <div className="flex items-center gap-2.5">
            <Cloud className="w-4 h-4 text-cyan-400" />
            <span className="text-xs text-slate-300">
              Estado: <strong className="text-white">{cloudState.isConnected ? '🟢 Ligado ao Puter.js' : '🟡 Modo Local'}</strong>
            </span>
          </div>
          <button
            onClick={handleCloudSync}
            className="w-full sm:w-auto flex items-center justify-center gap-1.5 rounded-xl border border-cyan-500/30 bg-cyan-950/40 px-3.5 py-2 min-h-[40px] text-xs font-semibold text-cyan-300 hover:bg-cyan-900/40 transition active:scale-95 touch-manipulation"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Sincronizar Dados Agora</span>
          </button>
        </div>

        {syncFeedback && (
          <div className="mt-3 rounded-xl bg-cyan-500/15 border border-cyan-500/30 p-2.5 text-xs text-cyan-300">
            {syncFeedback}
          </div>
        )}
      </div>

      {/* 2. ARQUITETURA E DOCUMENTAÇÃO PUTER.JS */}
      <div className="rounded-3xl glass-panel p-4 sm:p-6 border-cyan-500/20">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-blue-500/15 border border-blue-500/30 text-blue-400 shrink-0">
              <Code2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-bold text-white">Arquitetura Puter.js KV Store (User-Pays)</h3>
              <p className="text-xs text-slate-400">Armazenamento Chave-Valor descentralizado gerido pela conta de cada utilizador</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowCodeViewer(!showCodeViewer)}
              className="rounded-xl border border-slate-700 bg-slate-900/80 px-3 py-2 min-h-[40px] text-xs font-semibold text-slate-300 hover:bg-slate-800 transition active:scale-95 touch-manipulation"
            >
              {showCodeViewer ? 'Ocultar Estrutura' : 'Ver Estrutura KV'}
            </button>
            <button
              onClick={handleCopyCode}
              className={`flex items-center gap-1.5 rounded-xl px-4 py-2 min-h-[40px] text-xs font-bold transition shadow-sm active:scale-95 touch-manipulation ${
                copiedCode
                  ? 'bg-emerald-500 text-slate-950 font-black'
                  : 'bg-gradient-to-r from-cyan-500 to-blue-600 text-white hover:from-cyan-400 hover:to-blue-500'
              }`}
            >
              {copiedCode ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedCode ? 'Copiado!' : 'Copiar Estrutura'}</span>
            </button>
          </div>
        </div>

        {showCodeViewer && (
          <div className="mt-4 rounded-2xl bg-slate-950 p-4 border border-slate-800 font-mono-numeric text-[11px] text-slate-300 max-h-72 overflow-y-auto whitespace-pre-wrap leading-relaxed">
            {PUTER_ARCHITECTURE_DOC}
          </div>
        )}
      </div>

      {/* 3. ESTADO DA CONTA E AUTENTICAÇÃO PUTER.JS */}
      <div className="rounded-3xl glass-panel p-4 sm:p-6">
        <div className="flex items-center gap-3 border-b border-slate-800 pb-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 shrink-0">
            <Layers className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm sm:text-base font-bold text-white">Conta & Conexão Puter.js</h3>
            <p className="text-xs text-slate-400">Modelo descentralizado User-Pays sem chaves secretas no cliente</p>
          </div>
        </div>

        <div className="mt-5 space-y-4">
          <div className="rounded-2xl bg-slate-900/90 border border-slate-800 p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-slate-400">Sessão Atual:</span>
                <span className="text-xs font-bold text-white">
                  {cloudState.isConnected
                    ? `@${cloudState.username || cloudState.userEmail || 'Utilizador Puter'}`
                    : 'Não Autenticado (Modo Offline Local)'}
                </span>
              </div>
              <p className="text-[11px] text-slate-400">
                {cloudState.isConnected
                  ? 'Os teus dados são guardados e carregados automaticamente na tua conta Puter privada via puter.kv.'
                  : 'Ao iniciares sessão no Puter, os teus dados passam a sincronizar sem custos de alojamento para a aplicação.'}
              </p>
            </div>

            <div>
              {cloudState.isConnected ? (
                <button
                  type="button"
                  onClick={logout}
                  className="flex items-center gap-2 rounded-2xl border border-rose-500/30 bg-rose-950/30 px-4 py-2.5 min-h-[44px] text-xs font-bold text-rose-300 hover:bg-rose-900/40 transition active:scale-95"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Terminar Sessão</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handlePuterSignIn}
                  className="flex items-center gap-2 rounded-2xl bg-gradient-to-r from-cyan-500 to-blue-600 px-5 py-2.5 min-h-[44px] text-xs font-bold text-white shadow-md shadow-cyan-500/25 hover:from-cyan-400 hover:to-blue-500 transition active:scale-95"
                >
                  <LogIn className="w-4 h-4" />
                  <span>Entrar com Puter.js</span>
                </button>
              )}
            </div>
          </div>

          {authFeedback && (
            <div
              className={`rounded-2xl p-3 text-xs font-semibold flex items-start gap-2 animate-fadeIn ${
                authFeedback.type === 'success'
                  ? 'bg-emerald-950/40 border border-emerald-500/40 text-emerald-200'
                  : 'bg-rose-950/40 border border-rose-500/40 text-rose-200'
              }`}
            >
              {authFeedback.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              ) : (
                <XCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              )}
              <span className="flex-1">{authFeedback.message}</span>
            </div>
          )}
        </div>
      </div>

      {/* 4. PERFIL PESSOAL & MOEDA */}
      <div className="rounded-3xl glass-panel p-4 sm:p-6">
        <div className="flex items-center gap-3 border-b border-slate-800 pb-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-blue-500/10 border border-blue-500/30 text-blue-400 shrink-0">
            <User className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm sm:text-base font-bold text-white">Perfil Financeiro Pessoal</h3>
            <p className="text-xs text-slate-400">Dados do titular, moeda corrente e metas</p>
          </div>
        </div>

        <form onSubmit={handleSaveProfile} className="mt-5 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-medium text-slate-400">Nome Completo</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1.5 w-full rounded-2xl bg-slate-900 border border-slate-700 px-4 py-2.5 min-h-[44px] text-xs text-white focus:border-cyan-400 focus:outline-none"
                placeholder="Seu nome"
              />
            </div>

            <div>
              <label className="text-xs font-medium text-slate-400">Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1.5 w-full rounded-2xl bg-slate-900 border border-slate-700 px-4 py-2.5 min-h-[44px] text-xs text-white focus:border-cyan-400 focus:outline-none"
                placeholder="email@exemplo.com"
              />
            </div>

            <div>
              <label className="text-xs font-medium text-slate-400">Moeda da Aplicação</label>
              <select
                value={currency}
                onChange={(e: any) => setCurrency(e.target.value)}
                className="mt-1.5 w-full rounded-2xl bg-slate-900 border border-slate-700 px-3.5 py-2.5 min-h-[44px] text-xs text-white focus:border-cyan-400 focus:outline-none"
              >
                {Object.values(CURRENCY_CONFIGS).map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-medium text-slate-400">Meta Mensal de Poupança</label>
              <input
                type="number"
                step="10"
                value={savingsTarget}
                onChange={(e) => setSavingsTarget(e.target.value)}
                className="mt-1.5 w-full rounded-2xl bg-slate-900 border border-slate-700 px-4 py-2.5 min-h-[44px] text-xs font-mono-numeric text-white focus:border-cyan-400 focus:outline-none"
                placeholder="0"
              />
            </div>
          </div>

          <div className="flex items-center justify-between pt-2">
            {profileSaved && (
              <span className="text-xs text-emerald-400 font-semibold flex items-center gap-1">
                <CheckCircle2 className="w-4 h-4" /> Perfil atualizado!
              </span>
            )}
            <div className="ml-auto">
              <button
                type="submit"
                className="rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 px-5 py-2.5 min-h-[44px] text-xs font-bold text-white hover:from-blue-500 hover:to-indigo-500 transition active:scale-95 touch-manipulation"
              >
                Guardar Alterações
              </button>
            </div>
          </div>
        </form>
      </div>

      {/* 5. CÓPIA DE SEGURANÇA E RESTAURO COMPLETO (PUTER.KV) */}
      <div className="rounded-3xl glass-panel p-4 sm:p-6 border-cyan-500/20">
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <div>
            <h3 className="text-sm font-bold text-white">Cópia de Segurança e Restauro Completo (.json)</h3>
            <p className="text-xs text-slate-400">
              Exporta ou restaura todas as 6 chaves do <code className="text-cyan-300 font-mono">puter.kv</code> (Saldos, Transações, Juros 2,75%, Meta &amp; Poupança, Envelopes Anuais e Serviços)
            </p>
          </div>
        </div>

        <input
          ref={backupFileInputRef}
          type="file"
          accept=".json,application/json"
          onChange={handleBackupFileSelected}
          className="hidden"
        />

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleExportFullBackup}
            disabled={isExportingBackup}
            className="flex-1 sm:flex-none flex items-center justify-center gap-2 rounded-2xl border border-cyan-500/40 bg-cyan-950/30 px-4 py-2.5 min-h-[44px] text-xs font-bold text-cyan-200 hover:bg-cyan-900/40 hover:border-cyan-400 transition active:scale-95 disabled:opacity-50 touch-manipulation"
          >
            <Download className="w-4 h-4 text-cyan-400" />
            <span>{isExportingBackup ? 'A Exportar...' : '⬇️ Exportar Backup (.json)'}</span>
          </button>

          <button
            type="button"
            onClick={() => backupFileInputRef.current?.click()}
            disabled={isImportingBackup}
            className="flex-1 sm:flex-none flex items-center justify-center gap-2 rounded-2xl border border-blue-500/40 bg-blue-950/30 px-4 py-2.5 min-h-[44px] text-xs font-bold text-blue-200 hover:bg-blue-900/40 hover:border-blue-400 transition active:scale-95 disabled:opacity-50 touch-manipulation"
          >
            <Upload className="w-4 h-4 text-blue-400" />
            <span>{isImportingBackup ? 'A Restaurar...' : '⬆️ Importar Backup (.json)'}</span>
          </button>

          {!confirmingReset ? (
            <button
              type="button"
              onClick={() => setConfirmingReset(true)}
              className="flex-1 sm:flex-none flex items-center justify-center gap-2 rounded-2xl border border-rose-500/20 bg-rose-950/20 px-4 py-2.5 min-h-[44px] text-xs font-semibold text-rose-300 hover:bg-rose-900/30 transition active:scale-95 touch-manipulation"
            >
              <RotateCcw className="w-4 h-4 text-rose-400" />
              <span>Repor Campos a Zeros</span>
            </button>
          ) : (
            <div className="flex items-center gap-2 rounded-2xl border border-rose-500/40 bg-rose-950/40 px-3 py-2 text-xs">
              <span className="text-rose-200 font-semibold">Confirmar limpeza total?</span>
              <button
                type="button"
                onClick={() => {
                  resetToCleanState();
                  setConfirmingReset(false);
                  setBackupFeedback({
                    type: 'success',
                    message: 'Valores repostos a zeros com sucesso.',
                  });
                }}
                className="rounded-lg bg-rose-600 px-2.5 py-1 font-bold text-white hover:bg-rose-500 transition"
              >
                Sim, limpar
              </button>
              <button
                type="button"
                onClick={() => setConfirmingReset(false)}
                className="rounded-lg bg-slate-800 px-2.5 py-1 font-semibold text-slate-300 hover:bg-slate-700 transition"
              >
                Cancelar
              </button>
            </div>
          )}
        </div>

        {/* Inline confirmation before overwriting with imported backup */}
        {pendingBackup && (
          <div className="mt-4 rounded-2xl border border-amber-500/40 bg-amber-950/30 p-4 text-xs text-amber-100 space-y-3 animate-fadeIn">
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="font-bold text-white">
                  Confirmar restauro de “{pendingBackup.fileName}”?
                </p>
                <p className="text-amber-200/90 leading-relaxed">
                  Os dados atuais dos módulos encontrados serão substituídos pelos do ficheiro.
                  {' '}Encontrados: <strong>{pendingBackup.summary.keysFound.length} chaves</strong>
                  {' '}({pendingBackup.summary.transactionsCount} transações, {pendingBackup.summary.jurosCount} movimentos de juros, {pendingBackup.summary.metaRegistosCount} registos de meta, {pendingBackup.summary.envelopesCount} envelopes).
                  {pendingBackup.summary.exportedAt && (
                    <> Exportado em {new Date(pendingBackup.summary.exportedAt).toLocaleString('pt-PT')}.</>
                  )}
                </p>
              </div>
            </div>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setPendingBackup(null)}
                className="rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-800 transition"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleConfirmRestoreBackup}
                disabled={isImportingBackup}
                className="rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 px-4 py-2 text-xs font-bold text-slate-950 hover:from-amber-400 hover:to-orange-500 transition disabled:opacity-50"
              >
                {isImportingBackup ? 'A Restaurar...' : 'Confirmar Restauro'}
              </button>
            </div>
          </div>
        )}

        {backupFeedback && (
          <div
            className={`mt-4 rounded-2xl p-3.5 text-xs font-semibold flex items-start gap-2.5 animate-fadeIn ${
              backupFeedback.type === 'success'
                ? 'bg-emerald-950/40 border border-emerald-500/40 text-emerald-200'
                : 'bg-rose-950/40 border border-rose-500/40 text-rose-200'
            }`}
          >
            {backupFeedback.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            ) : (
              <XCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
            )}
            <span className="flex-1">{backupFeedback.message}</span>
            <button
              type="button"
              onClick={() => setBackupFeedback(null)}
              className="text-slate-400 hover:text-white"
            >
              ✕
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export const SettingsAndDiagnostics = memo(SettingsAndDiagnosticsComponent);
