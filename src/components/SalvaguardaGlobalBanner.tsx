import React, { useState, memo, useEffect } from 'react';
import {
  Shield,
  Target,
  Edit2,
  Check,
  X,
  PlayCircle,
  PauseCircle,
  TrendingUp,
  Eye,
  EyeOff,
  Sparkles,
  ArrowRightLeft,
  RefreshCw,
} from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import { formatCurrency } from '../lib/storage';
import { EditBalanceModal } from './modals/EditBalanceModal';

export const SalvaguardaGlobalBannerComponent: React.FC = () => {
  const {
    profile,
    salvaguardaTarget,
    salvaguardaRemaining,
    salvaguardaProgress,
    isSalvaguardaActiveThisMonth,
    toggleSalvaguardaMonth,
    updateSalvaguarda,
    updateSalvaguardaTarget,
    privacyMode,
    isSavingCloud,
  } = useFinance();

  // Local visibility state with persistence
  const [isVisible, setIsVisible] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('sasfinancas_salvaguarda_banner_visible');
      return saved !== null ? JSON.parse(saved) : true;
    } catch {
      return true;
    }
  });

  const toggleVisibility = () => {
    setIsVisible((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('sasfinancas_salvaguarda_banner_visible', JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  // Inline editing for current saved amount
  const [editingSal, setEditingSal] = useState(false);
  const [salInput, setSalInput] = useState(profile.salvaguarda.toString());

  // Inline editing for target goal
  const [editingTarget, setEditingTarget] = useState(false);
  const [targetInput, setTargetInput] = useState((profile.salvaguardaTarget || 0).toString());

  // Keep inputs synced when profile changes from external actions
  useEffect(() => {
    if (!editingSal) {
      setSalInput(profile.salvaguarda.toString());
    }
  }, [profile.salvaguarda, editingSal]);

  useEffect(() => {
    if (!editingTarget) {
      setTargetInput((profile.salvaguardaTarget || 0).toString());
    }
  }, [profile.salvaguardaTarget, editingTarget]);

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [modalTab, setModalTab] = useState<'saldoPos' | 'salvaguarda' | 'transfer'>('salvaguarda');

  const handleSaveSal = () => {
    const val = parseFloat(salInput);
    if (!isNaN(val) && val >= 0) {
      updateSalvaguarda(val);
    }
    setEditingSal(false);
  };

  const handleSaveTarget = () => {
    const val = parseFloat(targetInput);
    if (!isNaN(val) && val >= 0) {
      updateSalvaguardaTarget(val);
    }
    setEditingTarget(false);
  };

  const isTargetMet = salvaguardaTarget > 0 && (profile.salvaguarda || 0) >= salvaguardaTarget;
  const roundedProgress = Math.round(salvaguardaProgress);

  return (
    <div className="space-y-3 transform-gpu">
      {/* Banner Header with Show/Hide Toggle */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-cyan-500/15 border border-cyan-500/30 text-cyan-400 shadow-sm shadow-cyan-500/20 shrink-0">
            <Shield className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm sm:text-base font-bold text-white">
                Salvaguarda & Reserva Global
              </h3>
              <span className="rounded-md bg-cyan-500/15 px-2 py-0.5 text-[10px] font-extrabold text-cyan-300 border border-cyan-500/30">
                Meta Dinâmica
              </span>

              {isSavingCloud && (
                <span className="flex items-center gap-1 text-[10px] text-cyan-400 animate-pulse">
                  <RefreshCw className="w-3 h-3 animate-spin" />
                  <span>A guardar...</span>
                </span>
              )}
            </div>
            <p className="text-[11px] text-slate-400">
              Acompanhamento contínuo da tua meta de segurança financeira
            </p>
          </div>
        </div>

        {/* Visibility Toggle Button */}
        <button
          onClick={toggleVisibility}
          className="flex items-center gap-1.5 rounded-2xl border border-slate-700/80 bg-slate-900/90 px-3 py-1.5 min-h-[38px] text-xs font-semibold text-slate-300 hover:text-white hover:border-cyan-500/40 transition active:scale-95 touch-manipulation"
          title={isVisible ? 'Ocultar barra de salvaguarda' : 'Mostrar barra de salvaguarda'}
        >
          {isVisible ? (
            <>
              <EyeOff className="w-3.5 h-3.5 text-slate-400" />
              <span className="hidden sm:inline">Ocultar Bloco</span>
            </>
          ) : (
            <>
              <Eye className="w-3.5 h-3.5 text-cyan-400" />
              <span className="text-cyan-300">Mostrar Barra</span>
            </>
          )}
        </button>
      </div>

      {/* Main Salvaguarda Global Card */}
      {isVisible && (
        <div
          className={`group relative overflow-hidden rounded-3xl p-5 sm:p-6 border transition-all duration-300 backdrop-blur-xl shadow-2xl ${
            !isSalvaguardaActiveThisMonth
              ? 'border-amber-500/30 bg-gradient-to-br from-amber-950/25 via-slate-900/85 to-[#0b1329]'
              : isTargetMet
              ? 'border-emerald-500/40 bg-gradient-to-br from-emerald-950/30 via-slate-900/85 to-[#0b1329] shadow-emerald-500/10'
              : 'border-cyan-500/30 bg-gradient-to-br from-blue-950/35 via-slate-900/85 to-[#0b1329] shadow-cyan-500/10'
          }`}
        >
          {/* Ambient Glow */}
          <div className="absolute -right-12 -top-12 h-44 w-44 rounded-full bg-cyan-500/15 blur-3xl pointer-events-none" />

          {/* Top Bar inside Card: Values, Targets and Quick Actions */}
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-slate-800/80 pb-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Capital Guardado vs Objetivo
                </span>

                {/* Monthly Modulator Toggle */}
                <button
                  onClick={() => toggleSalvaguardaMonth()}
                  className={`flex items-center gap-1 text-[10px] font-bold rounded-full px-2.5 py-0.5 transition active:scale-95 touch-manipulation ${
                    isSalvaguardaActiveThisMonth
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 hover:bg-emerald-500/30'
                      : 'bg-amber-500/25 text-amber-300 border border-amber-500/40 hover:bg-amber-500/35 animate-pulse'
                  }`}
                  title="Clique para alternar o planeamento da Salvaguarda neste mês"
                >
                  {isSalvaguardaActiveThisMonth ? (
                    <>
                      <PlayCircle className="w-3 h-3 text-emerald-400" />
                      <span>Ativa neste Mês</span>
                    </>
                  ) : (
                    <>
                      <PauseCircle className="w-3 h-3 text-amber-400" />
                      <span>Pausada neste Mês</span>
                    </>
                  )}
                </button>
              </div>

              {/* Amount Display & Inline Editing */}
              <div className="mt-2">
                {editingSal ? (
                  <div className="flex items-center gap-2 animate-fadeIn">
                    <input
                      type="number"
                      step="0.01"
                      value={salInput}
                      onChange={(e) => setSalInput(e.target.value)}
                      className="w-48 rounded-2xl bg-slate-900 border border-cyan-400 px-3 py-2 text-xl font-mono-numeric font-bold text-white focus:outline-none min-h-[44px]"
                      autoFocus
                      placeholder="Valor Guardado"
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleSaveSal();
                        if (e.key === 'Escape') setEditingSal(false);
                      }}
                    />
                    <button
                      onClick={handleSaveSal}
                      className="rounded-2xl bg-cyan-500 p-2.5 min-h-[44px] min-w-[44px] flex items-center justify-center text-slate-950 hover:bg-cyan-400 font-bold active:scale-95 touch-manipulation"
                    >
                      <Check className="w-5 h-5" />
                    </button>
                    <button
                      onClick={() => setEditingSal(false)}
                      className="rounded-2xl bg-slate-800 p-2.5 min-h-[44px] min-w-[44px] flex items-center justify-center text-slate-400 hover:text-white active:scale-95 touch-manipulation"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>
                ) : (
                  <div className="flex items-baseline flex-wrap gap-2.5 font-mono-numeric">
                    <span
                      onClick={() => {
                        setSalInput(profile.salvaguarda.toString());
                        setEditingSal(true);
                      }}
                      className="text-3xl sm:text-4xl font-black tracking-tight text-white hover:text-cyan-300 transition cursor-pointer"
                      title="Clique para editar o valor guardado"
                    >
                      {privacyMode ? '••••••••' : formatCurrency(profile.salvaguarda, profile.currency)}
                    </span>
                    <span className="text-base sm:text-lg font-bold text-slate-400">
                      / {privacyMode ? '••••' : formatCurrency(profile.salvaguardaTarget || 0, profile.currency)}
                    </span>

                    <button
                      onClick={() => {
                        setSalInput(profile.salvaguarda.toString());
                        setEditingSal(true);
                      }}
                      className="p-1 text-slate-400 hover:text-cyan-300 transition"
                      title="Editar valor guardado"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Target & Actions on Right */}
            <div className="flex flex-wrap items-center gap-2 sm:gap-3">
              {editingTarget ? (
                <div className="flex items-center gap-1.5 animate-fadeIn">
                  <span className="text-xs text-slate-400 font-semibold">Meta:</span>
                  <input
                    type="number"
                    step="50"
                    value={targetInput}
                    onChange={(e) => setTargetInput(e.target.value)}
                    className="w-28 rounded-xl bg-slate-900 border border-cyan-400 px-2.5 py-1.5 text-xs font-mono-numeric font-bold text-white focus:outline-none min-h-[38px]"
                    autoFocus
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleSaveTarget();
                      if (e.key === 'Escape') setEditingTarget(false);
                    }}
                  />
                  <button
                    onClick={handleSaveTarget}
                    className="rounded-xl bg-cyan-500 p-2 text-slate-950 hover:bg-cyan-400 font-bold active:scale-95 touch-manipulation"
                  >
                    <Check className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => setEditingTarget(false)}
                    className="rounded-xl bg-slate-800 p-2 text-slate-400 hover:text-white active:scale-95 touch-manipulation"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => {
                    setTargetInput((profile.salvaguardaTarget || 0).toString());
                    setEditingTarget(true);
                  }}
                  className="flex items-center gap-1.5 rounded-2xl border border-slate-700/80 bg-slate-900/80 px-3.5 py-2 min-h-[42px] text-xs font-semibold text-slate-300 hover:text-cyan-300 hover:border-cyan-500/40 transition active:scale-95 touch-manipulation"
                  title="Alterar Meta Total da Salvaguarda"
                >
                  <Target className="w-4 h-4 text-cyan-400" />
                  <span>
                    Definir Meta:{' '}
                    <strong className="text-white font-mono-numeric">
                      {formatCurrency(profile.salvaguardaTarget || 0, profile.currency)}
                    </strong>
                  </span>
                  <Edit2 className="w-3 h-3 opacity-70" />
                </button>
              )}

              <button
                onClick={() => {
                  setModalTab('transfer');
                  setModalOpen(true);
                }}
                className="flex items-center gap-1.5 rounded-2xl bg-cyan-500/15 border border-cyan-500/30 px-3.5 py-2 min-h-[42px] text-xs font-bold text-cyan-300 hover:bg-cyan-500/25 transition active:scale-95 touch-manipulation"
              >
                <ArrowRightLeft className="w-4 h-4" />
                <span>Transferir do Digital</span>
              </button>
            </div>
          </div>

          {/* DYNAMIC PROGRESS BAR WITH INLINE TEXT INSIDE THE BAR */}
          <div className="mt-5 space-y-2.5">
            <div className="flex justify-between items-center text-xs font-bold text-slate-400">
              <span className="font-mono-numeric">0%</span>
              <div className="flex items-center gap-2 text-cyan-300 font-mono-numeric">
                <span className="text-base font-black text-white">{roundedProgress}%</span>
                <span className="text-[11px] text-slate-400 font-normal">da meta atingida</span>
              </div>
              <span className="font-mono-numeric">100%</span>
            </div>

            {/* Robust Styled Progress Bar with Dynamic Text Directly Inside */}
            <div className="relative h-10 w-full rounded-2xl bg-slate-950/90 overflow-hidden border border-cyan-500/30 p-1 shadow-inner flex items-center">
              {/* Fill Track */}
              <div
                className={`h-full rounded-xl transition-all duration-700 ease-out flex items-center justify-end px-3 ${
                  isTargetMet
                    ? 'bg-gradient-to-r from-emerald-500 via-teal-400 to-cyan-400 shadow-lg shadow-emerald-500/40'
                    : !isSalvaguardaActiveThisMonth
                    ? 'bg-gradient-to-r from-slate-700 to-slate-600'
                    : 'bg-gradient-to-r from-blue-600 via-cyan-500 to-teal-300 shadow-lg shadow-cyan-500/40'
                }`}
                style={{ width: `${Math.max(4, Math.min(100, roundedProgress))}%` }}
              />

              {/* Dynamic Text Directly INSIDE the Bar (Centered and High Contrast) */}
              <div className="absolute inset-0 flex items-center justify-center px-4 pointer-events-none select-none">
                <div className="flex items-center gap-2 text-xs sm:text-sm font-black text-white drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)] text-center truncate">
                  {!isSalvaguardaActiveThisMonth ? (
                    <span className="text-amber-300 flex items-center gap-1.5 font-bold">
                      <PauseCircle className="w-4 h-4 text-amber-400 shrink-0" />
                      Salvaguarda Pausada neste Mês (Sem aporte obrigatório)
                    </span>
                  ) : isTargetMet ? (
                    <span className="text-white flex items-center gap-1.5 font-black text-emerald-200">
                      <Sparkles className="w-4 h-4 text-yellow-300 shrink-0 animate-bounce" />
                      🎉 Parabéns! Meta 100% atingida ({formatCurrency(profile.salvaguarda, profile.currency)})
                    </span>
                  ) : (
                    <span className="flex items-center gap-1.5">
                      <TrendingUp className="w-4 h-4 text-cyan-200 shrink-0" />
                      Faltam{' '}
                      <span className="underline decoration-cyan-300 decoration-2 font-mono-numeric font-black text-cyan-100">
                        {privacyMode ? '••••' : formatCurrency(salvaguardaRemaining, profile.currency)}
                      </span>{' '}
                      para atingir o seu objetivo
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal */}
      <EditBalanceModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        initialTab={modalTab}
      />
    </div>
  );
};

export const SalvaguardaGlobalBanner = memo(SalvaguardaGlobalBannerComponent);
