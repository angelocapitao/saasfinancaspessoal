import React, { useState } from 'react';
import {
  X,
  Cloud,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  ShieldCheck,
  Play,
  XCircle,
  LogIn,
  Layers,
} from 'lucide-react';
import { useFinance } from '../../context/FinanceContext';
import { runPuterDiagnosticBattery, formatPuterAuthError } from '../../lib/puterClient';
import { DiagnosticTestResult } from '../../types/finance';

interface CloudSyncModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const CloudSyncModal: React.FC<CloudSyncModalProps> = ({ isOpen, onClose }) => {
  const { cloudState, checkCloudAuth, syncWithCloud, loginWithPuter } = useFinance();

  const [isTesting, setIsTesting] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [statusFeedback, setStatusFeedback] = useState<{ type: 'success' | 'error' | 'info'; text: string } | null>(null);

  // Diagnostic Test Battery State
  const [testResults, setTestResults] = useState<DiagnosticTestResult[] | null>(null);
  const [isTestingProbe, setIsTestingProbe] = useState(false);

  if (!isOpen) return null;

  const handleTestPuterCloudProbe = async () => {
    setIsTestingProbe(true);
    setStatusFeedback(null);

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

      setStatusFeedback({
        type: 'success',
        text: 'Sucesso: O fluxo Puter.js está operacional e a gravar dados!',
      });
    } catch (err: any) {
      console.error('Erro no teste de ligação Puter:', err);
      setStatusFeedback({
        type: 'error',
        text: `Erro: ${err?.message || err || 'Falha ao comunicar com o Puter KV'}`,
      });
    } finally {
      setIsTestingProbe(false);
    }
  };

  const handleRunBattery = async () => {
    setIsTesting(true);
    setStatusFeedback(null);

    try {
      const results = await runPuterDiagnosticBattery();
      setTestResults(results);
      await checkCloudAuth();
    } catch (e: any) {
      setStatusFeedback({ type: 'error', text: `Erro no teste: ${e.message}` });
    } finally {
      setIsTesting(false);
    }
  };

  const handleManualSync = async () => {
    setIsSyncing(true);
    setStatusFeedback(null);
    const result = await syncWithCloud();
    setIsSyncing(false);

    setStatusFeedback({
      type: result.success ? 'success' : 'error',
      text: result.message,
    });
  };

  const handleLoginClick = () => {
    const puterAuth = window.puter?.auth;
    if (!puterAuth || typeof puterAuth.signIn !== 'function') {
      const msg =
        'O script do Puter.js (https://js.puter.com/v2/) não carregou no navegador. Verifique a ligação à Internet ou bloqueadores de scripts e recarregue a página.';
      console.error('[Puter Auth Error] SDK missing:', { puter: window.puter });
      setStatusFeedback({ type: 'error', text: msg });
      return;
    }

    // Invocação imediata e síncrona no clique para preservar a permissão de gesto do utilizador
    let signInPromise: Promise<any>;
    try {
      signInPromise = window.puter!.auth.signIn();
    } catch (syncErr: any) {
      console.error('[Puter Auth Error]', syncErr);
      setStatusFeedback({ type: 'error', text: formatPuterAuthError(syncErr) });
      return;
    }

    setStatusFeedback(null);

    Promise.resolve(signInPromise)
      .then(async (user) => {
        if (user) {
          await loginWithPuter(user);
          setStatusFeedback({
            type: 'success',
            text: `Sessão iniciada com sucesso como @${user.username || user.email || 'Utilizador'}!`,
          });
        } else {
          setStatusFeedback({
            type: 'info',
            text: 'A autenticação Puter não devolveu um utilizador (janela fechada ou cancelada).',
          });
        }
      })
      .catch((err: any) => {
        console.error('[Puter Auth Error]', err);
        setStatusFeedback({
          type: 'error',
          text: formatPuterAuthError(err),
        });
      });
  };

  return (
    <div className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/80 p-4 backdrop-blur-md animate-fadeIn">
      <div className="w-full max-w-lg rounded-3xl border border-cyan-500/30 bg-[#0c1427] p-6 shadow-2xl text-slate-100 max-h-[92vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <div className={`flex h-10 w-10 items-center justify-center rounded-2xl border ${
              cloudState.isConnected
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                : 'bg-amber-500/10 border-amber-500/30 text-amber-400'
            }`}>
              <Cloud className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">Estado da Nuvem & Diagnóstico</h2>
              <p className="text-xs text-slate-400">Puter.js Key-Value Store e Bateria de 4 Testes</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-xl p-2 text-slate-400 hover:bg-slate-800 hover:text-white transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Status Banner */}
        <div className={`mt-5 rounded-2xl p-4 border transition-all ${
          cloudState.isConnected
            ? 'bg-emerald-950/30 border-emerald-500/40 text-emerald-200'
            : 'bg-amber-950/30 border-amber-500/30 text-amber-200'
        }`}>
          <div className="flex items-start gap-3">
            {cloudState.isConnected ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
            )}
            <div className="text-xs space-y-1">
              <p className="font-bold text-sm">
                {cloudState.isConnected
                  ? '🟢 Sincronizado com Puter.js'
                  : '🟡 Modo Local / Sessão Puter Desconectada'}
              </p>
              <p className="text-slate-300 leading-relaxed">
                {cloudState.isConnected
                  ? `Ligação ativa à conta Puter (${cloudState.username || cloudState.userEmail || 'Utilizador'}). Armazenamento em Key-Value descentralizado ativo.`
                  : 'A aplicação está a operar em armazenamento local seguro. Inicia sessão com a tua conta Puter para sincronizar os dados na nuvem (User-Pays).'}
              </p>
            </div>
          </div>
        </div>

        {/* Architecture details card */}
        <div className="mt-4 rounded-2xl bg-slate-900/90 p-4 border border-cyan-500/20 text-xs text-slate-300 space-y-2">
          <div className="flex items-center gap-2 text-cyan-400 font-bold">
            <Layers className="w-4 h-4" />
            <span>Arquitetura Descentralizada User-Pays</span>
          </div>
          <p className="text-[11px] leading-relaxed text-slate-400">
            Com o Puter.js, não existem chaves secretas de servidor nem limites centralizados. Os teus dados financeiros pertencem exclusivamente à tua conta Puter através de <code className="text-cyan-300 font-mono">puter.kv</code>.
          </p>
        </div>

        {/* Diagnostic Battery Run Section */}
        <div className="mt-4 rounded-2xl bg-slate-900/90 p-4 border border-cyan-500/20">
          <div className="flex items-center justify-between">
            <div>
              <h4 className="text-xs font-bold text-white">Bateria de 4 Testes de Conexão</h4>
              <p className="text-[11px] text-slate-400">SDK, Sessão Auth, Leitura (KV GET) e Escrita (KV SET)</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleTestPuterCloudProbe}
                disabled={isTestingProbe}
                className="flex items-center gap-1.5 rounded-xl border border-cyan-500/40 bg-slate-800/80 hover:bg-cyan-950/40 px-3 py-1.5 text-xs font-semibold text-cyan-300 hover:text-white transition disabled:opacity-50"
                title="Testar fluxo gravar -> ler -> apagar na chave teste_ligacao"
              >
                <CheckCircle2 className={`w-3.5 h-3.5 text-cyan-400 ${isTestingProbe ? 'animate-spin' : ''}`} />
                <span>{isTestingProbe ? 'A Testar...' : 'Testar Ligação à Nuvem (Puter)'}</span>
              </button>

              <button
                type="button"
                onClick={handleRunBattery}
                disabled={isTesting}
                className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 px-3.5 py-1.5 text-xs font-bold text-white shadow-md shadow-cyan-500/20 hover:from-cyan-400 hover:to-blue-500 transition disabled:opacity-50"
              >
                <Play className={`w-3.5 h-3.5 ${isTesting ? 'animate-spin' : ''}`} />
                <span>{isTesting ? 'A Testar...' : 'Executar Testes'}</span>
              </button>
            </div>
          </div>

          {/* Test Results Output */}
          {testResults && (
            <div className="mt-3 space-y-2 animate-fadeIn border-t border-slate-800 pt-3">
              {testResults.map((t) => (
                <div
                  key={t.id}
                  className={`rounded-xl p-2.5 text-xs border flex items-start gap-2 ${
                    t.status === 'success'
                      ? 'border-emerald-500/30 bg-emerald-950/20 text-emerald-200'
                      : t.status === 'error'
                      ? 'border-rose-500/30 bg-rose-950/20 text-rose-200'
                      : 'border-slate-800 bg-slate-950/40 text-slate-300'
                  }`}
                >
                  {t.status === 'success' ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  ) : t.status === 'error' ? (
                    <XCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                  ) : (
                    <RefreshCw className="w-4 h-4 text-cyan-400 animate-spin shrink-0 mt-0.5" />
                  )}
                  <div className="flex-1">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-white">{t.name}</span>
                      {t.durationMs !== undefined && (
                        <span className="text-[10px] font-mono-numeric text-slate-400">{t.durationMs}ms</span>
                      )}
                    </div>
                    {t.message && <p className="text-[11px] text-slate-300 mt-0.5">{t.message}</p>}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {statusFeedback && (
          <div className={`mt-4 rounded-2xl p-3 text-xs flex items-center gap-2 ${
            statusFeedback.type === 'success'
              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
              : statusFeedback.type === 'error'
              ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
              : 'bg-blue-500/20 text-blue-300 border border-blue-500/30'
          }`}>
            <span>{statusFeedback.text}</span>
          </div>
        )}

        {/* Actions section */}
        <div className="mt-6 flex items-center justify-between pt-2 border-t border-slate-800">
          {cloudState.isConnected ? (
            <button
              type="button"
              onClick={handleManualSync}
              disabled={isSyncing}
              className="flex items-center gap-2 rounded-2xl bg-slate-800 border border-cyan-500/30 px-4 py-2 text-xs font-medium text-cyan-300 hover:bg-slate-700 transition"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin text-cyan-400' : ''}`} />
              {isSyncing ? 'A Sincronizar...' : 'Sincronizar Agora'}
            </button>
          ) : (
            <button
              type="button"
              onClick={handleLoginClick}
              className="flex items-center gap-2 rounded-2xl bg-gradient-to-r from-cyan-500 to-blue-600 px-4 py-2 text-xs font-bold text-white shadow-md shadow-cyan-500/25 hover:from-cyan-400 hover:to-blue-500 transition"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Entrar com Puter</span>
            </button>
          )}

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-2xl border border-slate-700 px-4 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800 transition"
            >
              Fechar
            </button>
            <button
              type="button"
              onClick={handleRunBattery}
              disabled={isTesting}
              className="rounded-2xl bg-gradient-to-r from-cyan-500 to-blue-600 px-5 py-2 text-xs font-bold text-white shadow-lg shadow-cyan-500/25 hover:from-cyan-400 hover:to-blue-500 transition active:scale-95"
            >
              {isTesting ? 'A Validar...' : 'Validar & Testar'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
