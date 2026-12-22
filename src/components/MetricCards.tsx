import React, { useState, memo } from 'react';
import {
  CreditCard,
  Banknote,
  Shield,
  Sparkles,
  Edit2,
  Check,
  X,
  ArrowRightLeft,
  Activity,
  PlayCircle,
  PauseCircle,
  ToggleLeft,
  ToggleRight,
  Plus,
  Minus,
} from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import { formatCurrency } from '../lib/storage';
import { EditBalanceModal } from './modals/EditBalanceModal';

export const MetricCardsComponent: React.FC = () => {
  const {
    profile,
    saldoDigital,
    saldoFisico,
    includePhysicalInTotal,
    toggleIncludePhysicalInTotal,
    saldoPrincipal,
    metaReal,
    privacyMode,
    isSalvaguardaActiveThisMonth,
    toggleSalvaguardaMonth,
    updateSaldoDigital,
    updateSaldoFisico,
    updateSalvaguarda,
    quickAdjustBalance,
    healthScore,
  } = useFinance();

  // Inline editing states for Digital
  const [editingDigital, setEditingDigital] = useState(false);
  const [digitalInput, setDigitalInput] = useState(saldoDigital.toString());

  // Inline editing states for Físico
  const [editingFisico, setEditingFisico] = useState(false);
  const [fisicoInput, setFisicoInput] = useState(saldoFisico.toString());

  // Inline editing states for Salvaguarda
  const [editingSal, setEditingSal] = useState(false);
  const [salInput, setSalInput] = useState(profile.salvaguarda.toString());

  const [modalOpen, setModalOpen] = useState(false);
  const [modalTab, setModalTab] = useState<'saldoPos' | 'salvaguarda' | 'transfer'>('saldoPos');

  const handleSaveDigital = () => {
    const val = parseFloat(digitalInput);
    if (!isNaN(val) && val >= 0) {
      updateSaldoDigital(val);
    }
    setEditingDigital(false);
  };

  const handleSaveFisico = () => {
    const val = parseFloat(fisicoInput);
    if (!isNaN(val) && val >= 0) {
      updateSaldoFisico(val);
    }
    setEditingFisico(false);
  };

  const handleSaveSal = () => {
    const val = parseFloat(salInput);
    if (!isNaN(val) && val >= 0) {
      updateSalvaguarda(val);
    }
    setEditingSal(false);
  };

  const openModal = (tab: 'saldoPos' | 'salvaguarda' | 'transfer') => {
    setModalTab(tab);
    setModalOpen(true);
  };

  return (
    <>
      <div className="space-y-3.5 transform-gpu">
        {/* DUAL BALANCE SOURCE BAR: TOGGLE "Incluir dinheiro físico no saldo total" */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 rounded-2xl bg-slate-900/80 border border-slate-800 p-3 sm:px-4 backdrop-blur-md">
          <div className="flex items-center gap-2.5 text-xs">
            <span className="font-bold text-slate-300">Gestão de Saldo Duplo:</span>
            <div className="flex items-center gap-1.5">
              <span className="inline-flex items-center gap-1 rounded-lg bg-cyan-500/10 border border-cyan-500/30 px-2 py-0.5 text-[11px] font-semibold text-cyan-300">
                <CreditCard className="w-3 h-3 text-cyan-400" />
                Digital ({privacyMode ? '•••' : formatCurrency(saldoDigital, profile.currency)})
              </span>
              <span className="text-slate-500">+</span>
              <span className="inline-flex items-center gap-1 rounded-lg bg-amber-500/10 border border-amber-500/30 px-2 py-0.5 text-[11px] font-semibold text-amber-300">
                <Banknote className="w-3 h-3 text-amber-400" />
                Físico ({privacyMode ? '•••' : formatCurrency(saldoFisico, profile.currency)})
              </span>
            </div>
          </div>

          {/* Toggle Switch */}
          <button
            type="button"
            onClick={() => toggleIncludePhysicalInTotal()}
            className={`flex items-center gap-2 rounded-xl px-3 py-1.5 text-xs font-bold transition-all border active:scale-95 touch-manipulation min-h-[38px] ${
              includePhysicalInTotal
                ? 'bg-amber-500/20 text-amber-200 border-amber-500/50 shadow-sm shadow-amber-500/20'
                : 'bg-slate-800/80 text-slate-400 border-slate-700 hover:text-white'
            }`}
            title="Por defeito, o total calcula apenas Dinheiro Digital. Ative para somar o Dinheiro Físico."
          >
            {includePhysicalInTotal ? (
              <ToggleRight className="w-5 h-5 text-amber-400 shrink-0" />
            ) : (
              <ToggleLeft className="w-5 h-5 text-slate-400 shrink-0" />
            )}
            <span>Incluir dinheiro físico no saldo total</span>
            <span
              className={`rounded-full px-1.5 py-0.2 text-[9px] font-extrabold uppercase ${
                includePhysicalInTotal ? 'bg-amber-400 text-slate-950' : 'bg-slate-700 text-slate-300'
              }`}
            >
              {includePhysicalInTotal ? 'Ativo' : 'Desligado'}
            </span>
          </button>
        </div>

        {/* 4 MAIN METRIC CARDS */}
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
          {/* CARD 1: DINHEIRO DIGITAL / CONTA */}
          <div className="group relative overflow-hidden rounded-3xl glass-card-interactive p-4 sm:p-5 border-cyan-500/25">
            <div className="absolute -right-8 -top-8 h-28 w-28 rounded-full bg-cyan-500/15 blur-2xl group-hover:bg-cyan-500/25 transition-all pointer-events-none" />

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-cyan-500/15 border border-cyan-500/30 text-cyan-400 shadow-sm shadow-cyan-500/20 shrink-0">
                  <CreditCard className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-xs font-semibold text-slate-300">Dinheiro Digital</span>
                  <div className="flex items-center gap-1">
                    <span className="rounded bg-cyan-500/15 px-1.5 py-0.5 text-[9px] font-bold text-cyan-300 border border-cyan-500/30">
                      Revolut / MB WAY
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1">
                <button
                  onClick={() => {
                    setDigitalInput(saldoDigital.toString());
                    setEditingDigital(true);
                  }}
                  className="rounded-xl border border-slate-700/60 bg-slate-800/80 p-2 min-h-[38px] min-w-[38px] flex items-center justify-center text-slate-300 hover:border-cyan-500/50 hover:bg-slate-700 hover:text-cyan-300 transition active:scale-95 touch-manipulation"
                  title="Editar Dinheiro Digital"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="mt-3">
              {editingDigital ? (
                <div className="flex items-center gap-1.5 animate-fadeIn">
                  <input
                    type="number"
                    step="0.01"
                    value={digitalInput}
                    onChange={(e) => setDigitalInput(e.target.value)}
                    className="w-full rounded-2xl bg-slate-900 border border-cyan-400 px-3 py-2 text-lg font-mono-numeric font-bold text-white focus:outline-none min-h-[44px]"
                    autoFocus
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleSaveDigital();
                      if (e.key === 'Escape') setEditingDigital(false);
                    }}
                  />
                  <button
                    onClick={handleSaveDigital}
                    className="rounded-xl bg-cyan-500 p-2.5 min-h-[44px] min-w-[44px] flex items-center justify-center text-slate-950 font-bold active:scale-95"
                  >
                    <Check className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => setEditingDigital(false)}
                    className="rounded-xl bg-slate-800 p-2.5 min-h-[44px] min-w-[44px] flex items-center justify-center text-slate-400"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <div
                  onClick={() => {
                    setDigitalInput(saldoDigital.toString());
                    setEditingDigital(true);
                  }}
                  className="cursor-pointer group/val py-0.5"
                  title="Toque para editar diretamente"
                >
                  <p className="text-2xl sm:text-3xl font-black font-mono-numeric tracking-tight text-white group-hover/val:text-cyan-300 transition">
                    {privacyMode ? '••••••••' : formatCurrency(saldoDigital, profile.currency)}
                  </p>
                  <div className="mt-1 flex items-center justify-between text-[11px] text-slate-400">
                    <span className="text-cyan-400 flex items-center gap-1 font-medium">
                      <Edit2 className="w-3 h-3" /> Base de cálculo padrão
                    </span>
                    <span className="text-slate-500">Contas bancárias</span>
                  </div>
                </div>
              )}
            </div>

            {/* Quick Adjust Buttons */}
            <div className="mt-3 flex items-center gap-1.5 border-t border-slate-800/80 pt-2.5">
              <button
                type="button"
                onClick={() => quickAdjustBalance('saldoPos', -10)}
                className="flex-1 flex items-center justify-center gap-1 rounded-xl bg-slate-900 border border-slate-800 py-1.5 text-[11px] font-semibold text-rose-300 hover:bg-slate-800 transition active:scale-95"
              >
                <Minus className="w-3 h-3" /> 10€
              </button>
              <button
                type="button"
                onClick={() => quickAdjustBalance('saldoPos', 10)}
                className="flex-1 flex items-center justify-center gap-1 rounded-xl bg-slate-900 border border-slate-800 py-1.5 text-[11px] font-semibold text-emerald-300 hover:bg-slate-800 transition active:scale-95"
              >
                <Plus className="w-3 h-3" /> 10€
              </button>
              <button
                type="button"
                onClick={() => quickAdjustBalance('saldoPos', 50)}
                className="flex-1 flex items-center justify-center gap-1 rounded-xl bg-slate-900 border border-slate-800 py-1.5 text-[11px] font-semibold text-cyan-300 hover:bg-slate-800 transition active:scale-95"
              >
                <Plus className="w-3 h-3" /> 50€
              </button>
            </div>
          </div>

          {/* CARD 2: DINHEIRO FÍSICO / COFRE */}
          <div className="group relative overflow-hidden rounded-3xl glass-card-interactive p-4 sm:p-5 border-amber-500/25">
            <div className="absolute -right-8 -top-8 h-28 w-28 rounded-full bg-amber-500/10 blur-2xl group-hover:bg-amber-500/20 transition-all pointer-events-none" />

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-amber-500/15 border border-amber-500/30 text-amber-400 shadow-sm shadow-amber-500/20 shrink-0">
                  <Banknote className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-xs font-semibold text-slate-300">Dinheiro Físico</span>
                  <div className="flex items-center gap-1">
                    <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-[9px] font-bold text-amber-300 border border-amber-500/30">
                      Cofre / Carteira
                    </span>
                  </div>
                </div>
              </div>

              <button
                onClick={() => {
                  setFisicoInput(saldoFisico.toString());
                  setEditingFisico(true);
                }}
                className="rounded-xl border border-slate-700/60 bg-slate-800/80 p-2 min-h-[38px] min-w-[38px] flex items-center justify-center text-slate-300 hover:border-amber-500/50 hover:bg-slate-700 hover:text-amber-300 transition active:scale-95 touch-manipulation"
                title="Editar Dinheiro Físico"
              >
                <Edit2 className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="mt-3">
              {editingFisico ? (
                <div className="flex items-center gap-1.5 animate-fadeIn">
                  <input
                    type="number"
                    step="0.01"
                    value={fisicoInput}
                    onChange={(e) => setFisicoInput(e.target.value)}
                    className="w-full rounded-2xl bg-slate-900 border border-amber-400 px-3 py-2 text-lg font-mono-numeric font-bold text-white focus:outline-none min-h-[44px]"
                    autoFocus
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleSaveFisico();
                      if (e.key === 'Escape') setEditingFisico(false);
                    }}
                  />
                  <button
                    onClick={handleSaveFisico}
                    className="rounded-xl bg-amber-500 p-2.5 min-h-[44px] min-w-[44px] flex items-center justify-center text-slate-950 font-bold active:scale-95"
                  >
                    <Check className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => setEditingFisico(false)}
                    className="rounded-xl bg-slate-800 p-2.5 min-h-[44px] min-w-[44px] flex items-center justify-center text-slate-400"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <div
                  onClick={() => {
                    setFisicoInput(saldoFisico.toString());
                    setEditingFisico(true);
                  }}
                  className="cursor-pointer group/val py-0.5"
                  title="Toque para editar diretamente"
                >
                  <p className="text-2xl sm:text-3xl font-black font-mono-numeric tracking-tight text-amber-200 group-hover/val:text-amber-100 transition">
                    {privacyMode ? '••••••••' : formatCurrency(saldoFisico, profile.currency)}
                  </p>
                  <div className="mt-1 flex items-center justify-between text-[11px] text-slate-400">
                    <span className="text-amber-400/90 font-medium">
                      {includePhysicalInTotal ? '✓ Incluído no total' : '• Isolado (não somado)'}
                    </span>
                    <span className="text-slate-500">Notas / Moedas</span>
                  </div>
                </div>
              )}
            </div>

            {/* Quick Adjust Buttons */}
            <div className="mt-3 flex items-center gap-1.5 border-t border-slate-800/80 pt-2.5">
              <button
                type="button"
                onClick={() => quickAdjustBalance('saldoFisico', -5)}
                className="flex-1 flex items-center justify-center gap-1 rounded-xl bg-slate-900 border border-slate-800 py-1.5 text-[11px] font-semibold text-rose-300 hover:bg-slate-800 transition active:scale-95"
              >
                <Minus className="w-3 h-3" /> 5€
              </button>
              <button
                type="button"
                onClick={() => quickAdjustBalance('saldoFisico', 10)}
                className="flex-1 flex items-center justify-center gap-1 rounded-xl bg-slate-900 border border-slate-800 py-1.5 text-[11px] font-semibold text-amber-300 hover:bg-slate-800 transition active:scale-95"
              >
                <Plus className="w-3 h-3" /> 10€
              </button>
              <button
                type="button"
                onClick={() => quickAdjustBalance('saldoFisico', 20)}
                className="flex-1 flex items-center justify-center gap-1 rounded-xl bg-slate-900 border border-slate-800 py-1.5 text-[11px] font-semibold text-amber-300 hover:bg-slate-800 transition active:scale-95"
              >
                <Plus className="w-3 h-3" /> 20€
              </button>
            </div>
          </div>

          {/* CARD 3: SALVAGUARDA (RESERVA ACUMULADA) */}
          <div
            className={`group relative overflow-hidden rounded-3xl glass-card-interactive p-4 sm:p-5 border transition-all ${
              !isSalvaguardaActiveThisMonth
                ? 'border-amber-500/30 bg-slate-900/50'
                : 'border-blue-500/30'
            }`}
          >
            <div className="absolute -right-8 -top-8 h-28 w-28 rounded-full bg-blue-600/15 blur-2xl group-hover:bg-blue-600/25 transition-all pointer-events-none" />

            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-blue-500/15 border border-blue-500/30 text-blue-400 shadow-sm shadow-blue-500/20 shrink-0">
                  <Shield className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-semibold text-slate-300">Salvaguarda</span>
                    <span className="inline-block rounded bg-blue-500/15 px-1.5 py-0.5 text-[9px] font-bold text-blue-300 border border-blue-500/25">
                      Reserva
                    </span>
                  </div>

                  <button
                    onClick={() => toggleSalvaguardaMonth()}
                    className={`mt-0.5 flex items-center gap-1 text-[10px] font-bold rounded-full px-2 py-0.5 transition active:scale-95 touch-manipulation ${
                      isSalvaguardaActiveThisMonth
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 hover:bg-emerald-500/30'
                        : 'bg-amber-500/20 text-amber-300 border border-amber-500/40 hover:bg-amber-500/30'
                    }`}
                    title="Toque para alternar a Salvaguarda neste mês"
                  >
                    {isSalvaguardaActiveThisMonth ? (
                      <>
                        <PlayCircle className="w-3 h-3 text-emerald-400" />
                        <span>Ativa</span>
                      </>
                    ) : (
                      <>
                        <PauseCircle className="w-3 h-3 text-amber-400" />
                        <span>Pausada</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              <button
                onClick={() => openModal('salvaguarda')}
                className="rounded-xl border border-slate-700/60 bg-slate-800/80 p-2 min-h-[38px] min-w-[38px] flex items-center justify-center text-slate-300 hover:border-blue-500/50 hover:bg-slate-700 hover:text-blue-300 transition active:scale-95 touch-manipulation"
                title="Ajustar Salvaguarda"
              >
                <Edit2 className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="mt-3">
              {editingSal ? (
                <div className="flex items-center gap-1.5 animate-fadeIn">
                  <input
                    type="number"
                    step="0.01"
                    value={salInput}
                    onChange={(e) => setSalInput(e.target.value)}
                    className="w-full rounded-2xl bg-slate-900 border border-blue-400 px-3 py-2 text-lg font-mono-numeric font-bold text-white focus:outline-none min-h-[44px]"
                    autoFocus
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleSaveSal();
                      if (e.key === 'Escape') setEditingSal(false);
                    }}
                  />
                  <button
                    onClick={handleSaveSal}
                    className="rounded-xl bg-blue-600 p-2.5 min-h-[44px] min-w-[44px] flex items-center justify-center text-white font-bold active:scale-95"
                  >
                    <Check className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => setEditingSal(false)}
                    className="rounded-xl bg-slate-800 p-2.5 min-h-[44px] min-w-[44px] flex items-center justify-center text-slate-400"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <div
                  onClick={() => {
                    setSalInput(profile.salvaguarda.toString());
                    setEditingSal(true);
                  }}
                  className="cursor-pointer group/val py-0.5"
                  title="Toque para editar o valor guardado"
                >
                  <p className="text-2xl sm:text-3xl font-black font-mono-numeric tracking-tight text-blue-100 group-hover/val:text-blue-300 transition">
                    {privacyMode ? '••••••••' : formatCurrency(profile.salvaguarda, profile.currency)}
                  </p>
                  <div className="mt-1 flex items-center justify-between text-[11px] text-slate-400">
                    <span className="text-blue-300/90 font-medium">Meta: {formatCurrency(profile.salvaguardaTarget || 0, profile.currency)}</span>
                    <span className="text-slate-500">Reserva</span>
                  </div>
                </div>
              )}
            </div>

            <div className="mt-3 flex items-center gap-2 border-t border-slate-800/80 pt-2.5">
              <button
                onClick={() => openModal('transfer')}
                className="w-full flex items-center justify-center gap-1.5 rounded-xl border border-blue-500/25 bg-blue-950/40 py-2 min-h-[38px] text-xs font-semibold text-blue-300 hover:bg-blue-900/50 transition active:scale-95"
              >
                <ArrowRightLeft className="w-3.5 h-3.5" />
                <span>Transferir do Digital</span>
              </button>
            </div>
          </div>

          {/* CARD 4: META REAL (PATRIMÓNIO LÍQUIDO) */}
          <div className="group relative overflow-hidden rounded-3xl glass-panel-glow p-4 sm:p-5">
            <div className="absolute -right-8 -top-8 h-32 w-32 rounded-full bg-cyan-400/15 blur-2xl pointer-events-none" />

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-tr from-cyan-400 to-blue-600 text-slate-950 font-black shadow-md shadow-cyan-500/30 shrink-0">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-xs font-semibold text-slate-300">Meta Real</span>
                  <span className="ml-1.5 inline-block rounded bg-cyan-400/20 px-1.5 py-0.5 text-[9px] font-bold text-cyan-300 border border-cyan-400/30">
                    Automático
                  </span>
                </div>
              </div>

              <span className="text-[10px] font-mono-numeric text-cyan-400 font-bold bg-cyan-950/60 px-2 py-0.5 rounded-full border border-cyan-500/30">
                {includePhysicalInTotal ? 'Digital + Físico + Salva' : 'Digital + Salva'}
              </span>
            </div>

            <div className="mt-3">
              <p className="text-2xl sm:text-3xl font-black font-mono-numeric tracking-tight text-white text-glow-cyan">
                {privacyMode ? '••••••••' : formatCurrency(metaReal, profile.currency)}
              </p>
              <div className="mt-1 flex items-center justify-between text-[11px] text-slate-300">
                <span className="text-slate-400">Património Total</span>
                <span className="font-semibold text-cyan-300">
                  {includePhysicalInTotal ? 'Físico Incluído' : 'Apenas Digital'}
                </span>
              </div>
            </div>

            <div className="mt-3 flex items-center justify-between border-t border-cyan-500/20 pt-2.5 text-[11px]">
              <span className="text-slate-400">Saúde Financeira:</span>
              <span
                className={`font-semibold px-2 py-0.5 rounded-md ${
                  healthScore.rating === 'Excelente'
                    ? 'bg-emerald-500/20 text-emerald-300'
                    : healthScore.rating === 'Sólido'
                    ? 'bg-cyan-500/20 text-cyan-300'
                    : 'bg-amber-500/20 text-amber-300'
                }`}
              >
                {healthScore.rating} ({healthScore.score}/100)
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Modal for quick edits */}
      <EditBalanceModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        initialTab={modalTab}
      />
    </>
  );
};

export const MetricCards = memo(MetricCardsComponent);
