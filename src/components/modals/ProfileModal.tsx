import React, { useState, useRef } from 'react';
import {
  X,
  User,
  Mail,
  DollarSign,
  Download,
  Upload,
  RotateCcw,
  Check,
  Sparkles,
  LogIn,
  LogOut,
  ShieldCheck,
  AlertTriangle,
} from 'lucide-react';
import { useFinance } from '../../context/FinanceContext';
import { CurrencyCode } from '../../types/finance';
import { CURRENCY_CONFIGS } from '../../lib/storage';
import {
  exportAllPuterKVBackup,
  validateAndParseBackupJSON,
  importAllPuterKVBackup,
  BackupValidationResult,
} from '../../lib/puterClient';
import { AuthModal } from './AuthModal';

interface ProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ProfileModal: React.FC<ProfileModalProps> = ({ isOpen, onClose }) => {
  const {
    profile,
    updateProfile,
    resetToCleanState,
    isAuthenticated,
    activeUserEmail,
    logout,
  } = useFinance();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [name, setName] = useState(profile.name);
  const [email, setEmail] = useState(profile.email || activeUserEmail || '');
  const [currency, setCurrency] = useState<CurrencyCode>(profile.currency);
  const [savingsTarget, setSavingsTarget] = useState(profile.monthlySavingsTarget.toString());
  const [notification, setNotification] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [pendingBackup, setPendingBackup] = useState<{
    fileName: string;
    rawJson: string;
    summary: NonNullable<BackupValidationResult['summary']>;
  } | null>(null);
  const [confirmingReset, setConfirmingReset] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const target = parseFloat(savingsTarget) || 0;

    updateProfile({
      name: name.trim(),
      email: email.trim(),
      currency,
      monthlySavingsTarget: target,
    });

    setNotification({ type: 'success', text: 'Perfil atualizado com sucesso!' });
    setTimeout(() => {
      onClose();
    }, 700);
  };

  const handleExport = async () => {
    try {
      const res = await exportAllPuterKVBackup();
      setNotification({
        type: 'success',
        text: `Backup completo guardado (${res.fileName} — ${res.keysExported} módulos).`,
      });
    } catch (err: any) {
      setNotification({
        type: 'error',
        text: err?.message || 'Erro ao exportar backup JSON.',
      });
    }
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setNotification(null);
    setPendingBackup(null);

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = typeof event.target?.result === 'string' ? event.target.result : '';
      const validation = validateAndParseBackupJSON(content);
      if (!validation.valid || !validation.summary) {
        setNotification({
          type: 'error',
          text: validation.error || 'Ficheiro inválido ou corrompido.',
        });
        return;
      }
      setPendingBackup({
        fileName: file.name,
        rawJson: content,
        summary: validation.summary,
      });
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleConfirmRestore = async () => {
    if (!pendingBackup) return;
    const res = await importAllPuterKVBackup(pendingBackup.rawJson);
    if (res.success) {
      setPendingBackup(null);
      setNotification({ type: 'success', text: `${res.message} A recarregar...` });
      setTimeout(() => {
        window.location.reload();
      }, 900);
    } else {
      setNotification({ type: 'error', text: res.message });
    }
  };

  const handleReset = () => {
    resetToCleanState();
    setConfirmingReset(false);
    setNotification({ type: 'success', text: 'Valores limpos com sucesso!' });
    setTimeout(() => {
      onClose();
    }, 700);
  };

  return (
    <>
      <div className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/80 p-4 backdrop-blur-md animate-fadeIn">
        <div className="w-full max-w-lg rounded-3xl border border-cyan-500/30 bg-[#0c1427] p-6 shadow-2xl text-slate-100 max-h-[90vh] overflow-y-auto">
          <div className="flex items-center justify-between border-b border-slate-800 pb-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-400">
                <User className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-white">Área Pessoal & Definições</h2>
                <p className="text-xs text-slate-400">Sessão Puter.js e Preferências da Conta</p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="rounded-xl p-2 text-slate-400 hover:bg-slate-800 hover:text-white transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* User Auth Status Banner */}
          <div className="mt-4 rounded-2xl bg-slate-900/90 p-4 border border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className={`h-9 w-9 rounded-xl flex items-center justify-center ${
                isAuthenticated ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' : 'bg-slate-800 text-slate-400'
              }`}>
                <User className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs font-bold text-white">
                  {isAuthenticated ? `Sessão Iniciada (${activeUserEmail})` : 'Modo Convidado / Não Autenticado'}
                </p>
                <p className="text-[11px] text-slate-400">
                  {isAuthenticated
                    ? 'Os seus dados são sincronizados automaticamente com a sua conta Puter.'
                    : 'Inicie sessão para guardar os seus dados na sua conta Puter (User-Pays).'}
                </p>
              </div>
            </div>

            {isAuthenticated ? (
              <button
                type="button"
                onClick={() => {
                  logout();
                  onClose();
                }}
                className="flex items-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-950/40 px-3 py-1.5 text-xs font-bold text-rose-300 hover:bg-rose-900/50 transition"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sair</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setShowAuthModal(true)}
                className="flex items-center gap-1.5 rounded-xl bg-cyan-500 px-3.5 py-1.5 text-xs font-bold text-slate-950 hover:bg-cyan-400 transition"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Entrar</span>
              </button>
            )}
          </div>

          {notification && (
            <div
              className={`mt-4 flex items-center gap-2 rounded-2xl p-3 text-xs ${
                notification.type === 'success'
                  ? 'bg-emerald-500/20 border border-emerald-500/30 text-emerald-300'
                  : 'bg-rose-500/20 border border-rose-500/30 text-rose-300'
              }`}
            >
              {notification.type === 'success' ? (
                <Check className="w-4 h-4 text-emerald-400 shrink-0" />
              ) : (
                <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
              )}
              <span>{notification.text}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-medium text-slate-400">Nome do Titular</label>
                <div className="relative mt-1.5">
                  <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full rounded-2xl bg-slate-900 border border-slate-700 pl-10 pr-4 py-2.5 text-xs text-white focus:border-cyan-400 focus:outline-none"
                    placeholder="Seu nome"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-medium text-slate-400">Correio Eletrónico (Email)</label>
                <div className="relative mt-1.5">
                  <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full rounded-2xl bg-slate-900 border border-slate-700 pl-10 pr-4 py-2.5 text-xs text-white focus:border-cyan-400 focus:outline-none"
                    placeholder="email@exemplo.com"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-medium text-slate-400">Moeda Principal</label>
                <select
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
                  className="mt-1.5 w-full rounded-2xl bg-slate-900 border border-slate-700 px-3.5 py-2.5 text-xs text-white focus:border-cyan-400 focus:outline-none"
                >
                  {Object.values(CURRENCY_CONFIGS).map((curr) => (
                    <option key={curr.code} value={curr.code}>
                      {curr.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs font-medium text-slate-400">Meta Mensal de Poupança</label>
                <div className="relative mt-1.5">
                  <DollarSign className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input
                    type="number"
                    step="10"
                    min="0"
                    value={savingsTarget}
                    onChange={(e) => setSavingsTarget(e.target.value)}
                    className="w-full rounded-2xl bg-slate-900 border border-slate-700 pl-10 pr-4 py-2.5 text-xs font-mono-numeric text-white focus:border-cyan-400 focus:outline-none"
                    placeholder="0"
                  />
                </div>
              </div>
            </div>

            {/* Backup and Clean Management */}
            <div className="pt-2 border-t border-slate-800 space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Gestão e Limpeza de Dados
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={handleExport}
                  className="flex items-center justify-center gap-2 rounded-2xl border border-slate-700 bg-slate-900/90 py-2.5 px-3 text-xs font-medium text-slate-200 hover:bg-slate-800 hover:border-cyan-500/40 transition"
                >
                  <Download className="w-3.5 h-3.5 text-cyan-400" />
                  ⬇️ Exportar Backup (.json)
                </button>

                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleImportFile}
                  accept=".json,application/json"
                  className="hidden"
                />

                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="flex items-center justify-center gap-2 rounded-2xl border border-slate-700 bg-slate-900/90 py-2.5 px-3 text-xs font-medium text-slate-200 hover:bg-slate-800 hover:border-blue-500/40 transition"
                >
                  <Upload className="w-3.5 h-3.5 text-blue-400" />
                  ⬆️ Importar Backup (.json)
                </button>
              </div>

              {pendingBackup && (
                <div className="rounded-2xl border border-amber-500/40 bg-amber-950/30 p-3 text-xs text-amber-100 space-y-2">
                  <p className="font-bold text-white">
                    Confirmar restauro de “{pendingBackup.fileName}”?
                  </p>
                  <p className="text-[11px] text-amber-200/90">
                    {pendingBackup.summary.keysFound.length} chaves encontradas ({pendingBackup.summary.transactionsCount} transações, {pendingBackup.summary.jurosCount} juros, {pendingBackup.summary.envelopesCount} envelopes).
                  </p>
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setPendingBackup(null)}
                      className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-[11px] font-semibold text-slate-300"
                    >
                      Cancelar
                    </button>
                    <button
                      type="button"
                      onClick={handleConfirmRestore}
                      className="rounded-lg bg-amber-500 px-3 py-1.5 text-[11px] font-bold text-slate-950"
                    >
                      Confirmar Restauro
                    </button>
                  </div>
                </div>
              )}

              {!confirmingReset ? (
                <button
                  type="button"
                  onClick={() => setConfirmingReset(true)}
                  className="w-full flex items-center justify-center gap-2 rounded-2xl border border-rose-500/20 bg-rose-950/20 py-2 text-xs font-medium text-rose-300 hover:bg-rose-900/30 transition"
                >
                  <RotateCcw className="w-3.5 h-3.5 text-rose-400" />
                  Limpar Todos os Valores (Repor a Zeros)
                </button>
              ) : (
                <div className="flex items-center justify-between gap-2 rounded-2xl border border-rose-500/40 bg-rose-950/40 px-3 py-2 text-xs">
                  <span className="text-rose-200 font-semibold">Limpar todos os dados?</span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setConfirmingReset(false)}
                      className="rounded-lg bg-slate-800 px-2.5 py-1 text-slate-300"
                    >
                      Cancelar
                    </button>
                    <button
                      type="button"
                      onClick={handleReset}
                      className="rounded-lg bg-rose-600 px-2.5 py-1 font-bold text-white"
                    >
                      Sim
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div className="mt-6 flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-2xl border border-slate-700 px-5 py-2.5 text-xs font-medium text-slate-300 hover:bg-slate-800 transition"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="rounded-2xl bg-gradient-to-r from-cyan-500 to-blue-600 px-6 py-2.5 text-xs font-bold text-white shadow-lg shadow-cyan-500/25 hover:from-cyan-400 hover:to-blue-500 transition active:scale-95"
              >
                Guardar Alterações
              </button>
            </div>
          </form>
        </div>
      </div>

      <AuthModal
        isOpen={showAuthModal}
        onClose={() => setShowAuthModal(false)}
        initialMode="login"
      />
    </>
  );
};
