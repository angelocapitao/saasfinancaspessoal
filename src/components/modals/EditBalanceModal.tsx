import React, { useState, useEffect } from 'react';
import { X, Wallet, Shield, ArrowRightLeft, Check, Target, PauseCircle, PlayCircle } from 'lucide-react';
import { useFinance } from '../../context/FinanceContext';
import { formatCurrency } from '../../lib/storage';

interface EditBalanceModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialTab?: 'saldoPos' | 'salvaguarda' | 'transfer';
}

export const EditBalanceModal: React.FC<EditBalanceModalProps> = ({
  isOpen,
  onClose,
  initialTab = 'saldoPos',
}) => {
  const {
    profile,
    updateSaldoPos,
    updateSalvaguarda,
    updateSalvaguardaTarget,
    toggleSalvaguardaMonth,
    transferBetweenBalances,
    quickAdjustBalance,
  } = useFinance();

  const [activeTab, setActiveTab] = useState<'saldoPos' | 'salvaguarda' | 'transfer'>(initialTab);
  const [posValue, setPosValue] = useState<string>(profile.saldoPos.toString());
  const [salvaguardaValue, setSalvaguardaValue] = useState<string>(profile.salvaguarda.toString());
  const [salvaguardaTargetValue, setSalvaguardaTargetValue] = useState<string>(
    (profile.salvaguardaTarget || 0).toString()
  );
  const [salvaguardaActiveThisMonth, setSalvaguardaActiveThisMonth] = useState<boolean>(
    profile.salvaguardaActiveThisMonth !== false
  );

  const [transferAmount, setTransferAmount] = useState<string>('100');
  const [transferDirection, setTransferDirection] = useState<'posToSal' | 'salToPos'>('posToSal');
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
      setPosValue(profile.saldoPos.toString());
      setSalvaguardaValue(profile.salvaguarda.toString());
      setSalvaguardaTargetValue((profile.salvaguardaTarget || 0).toString());
      setSalvaguardaActiveThisMonth(profile.salvaguardaActiveThisMonth !== false);
      setSuccessMessage(null);
    }
  }, [isOpen, initialTab, profile.saldoPos, profile.salvaguarda, profile.salvaguardaTarget, profile.salvaguardaActiveThisMonth]);

  if (!isOpen) return null;

  const currentSalVal = parseFloat(salvaguardaValue) || 0;
  const currentTargetVal = parseFloat(salvaguardaTargetValue) || 0;
  const calcFaltam = Math.max(0, currentTargetVal - currentSalVal);
  const calcProgress = currentTargetVal > 0 ? Math.min(100, Math.round((currentSalVal / currentTargetVal) * 100)) : 0;

  const handleSaveDirect = (e: React.FormEvent) => {
    e.preventDefault();
    if (activeTab === 'saldoPos') {
      const num = parseFloat(posValue);
      if (!isNaN(num)) {
        updateSaldoPos(num);
        setSuccessMessage('Saldo POS atualizado com sucesso!');
        setTimeout(() => onClose(), 800);
      }
    } else if (activeTab === 'salvaguarda') {
      const numSal = parseFloat(salvaguardaValue);
      const numTarget = parseFloat(salvaguardaTargetValue);

      if (!isNaN(numSal)) {
        updateSalvaguarda(numSal);
      }
      if (!isNaN(numTarget)) {
        updateSalvaguardaTarget(numTarget);
      }
      toggleSalvaguardaMonth(salvaguardaActiveThisMonth);

      setSuccessMessage('Salvaguarda e Meta atualizadas com sucesso!');
      setTimeout(() => onClose(), 800);
    } else if (activeTab === 'transfer') {
      const amt = parseFloat(transferAmount);
      if (!isNaN(amt) && amt > 0) {
        if (transferDirection === 'posToSal') {
          transferBetweenBalances('saldoPos', 'salvaguarda', amt);
          setSuccessMessage(`Transferido ${formatCurrency(amt, profile.currency)} para a Salvaguarda!`);
        } else {
          transferBetweenBalances('salvaguarda', 'saldoPos', amt);
          setSuccessMessage(`Transferido ${formatCurrency(amt, profile.currency)} para o Saldo POS!`);
        }
        setTimeout(() => onClose(), 900);
      }
    }
  };

  const handleQuickAdd = (type: 'saldoPos' | 'salvaguarda', amount: number) => {
    quickAdjustBalance(type, amount);
    if (type === 'saldoPos') {
      setPosValue((prev) => Math.max(0, (parseFloat(prev) || 0) + amount).toFixed(2));
    } else {
      setSalvaguardaValue((prev) => Math.max(0, (parseFloat(prev) || 0) + amount).toFixed(2));
    }
  };

  return (
    <div className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/80 p-4 backdrop-blur-md animate-fadeIn">
      <div className="w-full max-w-lg rounded-3xl border border-cyan-500/30 bg-[#0c1427] p-5 sm:p-6 shadow-2xl text-slate-100 relative max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 shrink-0">
              <ArrowRightLeft className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-white">Gestão de Saldos & Salvaguarda</h2>
              <p className="text-xs text-slate-400">Ajuste valores, defina a Meta e ative/pause mensalmente</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-xl p-2 text-slate-400 hover:bg-slate-800 hover:text-white transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Switcher */}
        <div className="mt-4 grid grid-cols-3 gap-1.5 sm:gap-2 rounded-2xl bg-slate-900/90 p-1.5 border border-slate-800">
          <button
            type="button"
            onClick={() => setActiveTab('saldoPos')}
            className={`flex items-center justify-center gap-1 rounded-xl py-2 min-h-[40px] text-xs font-semibold transition-all touch-manipulation ${
              activeTab === 'saldoPos'
                ? 'bg-cyan-500 text-slate-950 shadow-md shadow-cyan-500/30 font-bold'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Wallet className="w-3.5 h-3.5" />
            <span>Saldo POS</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('salvaguarda')}
            className={`flex items-center justify-center gap-1 rounded-xl py-2 min-h-[40px] text-xs font-semibold transition-all touch-manipulation ${
              activeTab === 'salvaguarda'
                ? 'bg-blue-600 text-white shadow-md shadow-blue-600/30 font-bold'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Shield className="w-3.5 h-3.5" />
            <span>Salvaguarda</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('transfer')}
            className={`flex items-center justify-center gap-1 rounded-xl py-2 min-h-[40px] text-xs font-semibold transition-all touch-manipulation ${
              activeTab === 'transfer'
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30 font-bold'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <ArrowRightLeft className="w-3.5 h-3.5" />
            <span>Transferir</span>
          </button>
        </div>

        {successMessage && (
          <div className="mt-4 flex items-center gap-2 rounded-2xl bg-emerald-500/20 border border-emerald-500/40 p-3 text-xs font-medium text-emerald-300">
            <Check className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{successMessage}</span>
          </div>
        )}

        <form onSubmit={handleSaveDirect} className="mt-4 space-y-4">
          {activeTab === 'saldoPos' && (
            <div className="space-y-4">
              <div className="rounded-2xl bg-slate-900/60 p-4 border border-cyan-500/20">
                <label className="text-xs font-medium text-slate-400">Saldo POS Disponível Atual</label>
                <div className="relative mt-2">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-lg font-bold text-cyan-400">
                    {profile.currency === 'EUR' ? '€' : '$'}
                  </span>
                  <input
                    type="number"
                    step="0.01"
                    value={posValue}
                    onChange={(e) => setPosValue(e.target.value)}
                    className="w-full rounded-2xl bg-slate-950 border border-slate-700 pl-10 pr-4 py-3 min-h-[44px] text-xl font-mono-numeric font-bold text-white focus:border-cyan-400 focus:outline-none"
                    placeholder="0.00"
                    required
                  />
                </div>
              </div>

              {/* Quick Adjust Buttons */}
              <div>
                <span className="text-xs font-medium text-slate-400">Ajustes Rápidos:</span>
                <div className="mt-2 grid grid-cols-4 gap-2">
                  {[
                    { label: '+50', val: 50 },
                    { label: '+100', val: 100 },
                    { label: '+500', val: 500 },
                    { label: '-50', val: -50 },
                  ].map((btn) => (
                    <button
                      key={btn.label}
                      type="button"
                      onClick={() => handleQuickAdd('saldoPos', btn.val)}
                      className="rounded-xl border border-slate-700 bg-slate-800/80 py-2 min-h-[40px] text-xs font-semibold text-slate-200 hover:bg-slate-700 hover:border-cyan-400/50 transition active:scale-95 touch-manipulation"
                    >
                      {btn.label} {profile.currency === 'EUR' ? '€' : '$'}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'salvaguarda' && (
            <div className="space-y-4">
              {/* Field 1: Valor Acumulado */}
              <div className="rounded-2xl bg-slate-900/60 p-4 border border-blue-500/20">
                <div className="flex justify-between items-center">
                  <label className="text-xs font-medium text-slate-300">Valor Acumulado / Guardado (Atual)</label>
                  <span className="text-[11px] text-blue-400 font-bold font-mono-numeric">
                    {formatCurrency(currentSalVal, profile.currency)}
                  </span>
                </div>
                <div className="relative mt-2">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-lg font-bold text-blue-400">
                    {profile.currency === 'EUR' ? '€' : '$'}
                  </span>
                  <input
                    type="number"
                    step="0.01"
                    value={salvaguardaValue}
                    onChange={(e) => setSalvaguardaValue(e.target.value)}
                    className="w-full rounded-2xl bg-slate-950 border border-slate-700 pl-10 pr-4 py-3 min-h-[44px] text-xl font-mono-numeric font-bold text-white focus:border-blue-400 focus:outline-none"
                    placeholder="0.00"
                    required
                  />
                </div>
              </div>

              {/* Field 2: Objetivo / Meta da Salvaguarda */}
              <div className="rounded-2xl bg-slate-900/60 p-4 border border-cyan-500/20">
                <div className="flex justify-between items-center">
                  <div className="flex items-center gap-1.5">
                    <Target className="w-3.5 h-3.5 text-cyan-400" />
                    <label className="text-xs font-medium text-slate-300">Objetivo / Meta da Salvaguarda</label>
                  </div>
                  <span className="text-[11px] text-cyan-300 font-bold font-mono-numeric">
                    Meta: {formatCurrency(currentTargetVal, profile.currency)}
                  </span>
                </div>
                <div className="relative mt-2">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-lg font-bold text-cyan-400">
                    {profile.currency === 'EUR' ? '€' : '$'}
                  </span>
                  <input
                    type="number"
                    step="50"
                    min="0"
                    value={salvaguardaTargetValue}
                    onChange={(e) => setSalvaguardaTargetValue(e.target.value)}
                    className="w-full rounded-2xl bg-slate-950 border border-slate-700 pl-10 pr-4 py-3 min-h-[44px] text-xl font-mono-numeric font-bold text-white focus:border-cyan-400 focus:outline-none"
                    placeholder="Ex: 1000.00"
                  />
                </div>

                {/* Calculation of "Valor em Falta" & Progress preview */}
                {currentTargetVal > 0 && (
                  <div className="mt-3 pt-3 border-t border-slate-800/80 space-y-1.5">
                    <div className="flex justify-between items-center text-xs">
                      <span className="text-slate-400 font-medium">Progresso da Meta:</span>
                      {currentSalVal >= currentTargetVal ? (
                        <span className="text-emerald-400 font-bold flex items-center gap-1">
                          <Check className="w-3.5 h-3.5" /> Meta Atingida! (100%)
                        </span>
                      ) : (
                        <span className="text-amber-300 font-bold font-mono-numeric">
                          Faltam {formatCurrency(calcFaltam, profile.currency)} ({calcProgress}%)
                        </span>
                      )}
                    </div>
                    <div className="h-2 w-full rounded-full bg-slate-950 overflow-hidden border border-slate-800">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-blue-500 to-cyan-400 transition-all duration-300"
                        style={{ width: `${calcProgress}%` }}
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Field 3: Modulador Mensal (Ativar / Pausar neste mês) */}
              <div className="rounded-2xl bg-slate-900/60 p-4 border border-slate-800">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-xs font-bold text-white flex items-center gap-1.5">
                      {salvaguardaActiveThisMonth ? (
                        <PlayCircle className="w-4 h-4 text-emerald-400" />
                      ) : (
                        <PauseCircle className="w-4 h-4 text-amber-400" />
                      )}
                      Planeamento da Salvaguarda neste Mês
                    </span>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      {salvaguardaActiveThisMonth
                        ? '🟢 Ativa: O dashboard monitoriza e incentiva a poupança este mês.'
                        : '⏸️ Pausada: Sem exigência de aporte para o mês selecionado.'}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setSalvaguardaActiveThisMonth((prev) => !prev)}
                    className={`rounded-xl px-3 py-1.5 text-xs font-bold transition active:scale-95 touch-manipulation ${
                      salvaguardaActiveThisMonth
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                        : 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                    }`}
                  >
                    {salvaguardaActiveThisMonth ? 'Ativa neste Mês' : 'Pausada neste Mês'}
                  </button>
                </div>
              </div>

              {/* Quick Adjust Buttons */}
              <div>
                <span className="text-xs font-medium text-slate-400">Adicionar Depósito Rápido à Salvaguarda:</span>
                <div className="mt-2 grid grid-cols-4 gap-2">
                  {[
                    { label: '+50', val: 50 },
                    { label: '+100', val: 100 },
                    { label: '+250', val: 250 },
                    { label: '+500', val: 500 },
                  ].map((btn) => (
                    <button
                      key={btn.label}
                      type="button"
                      onClick={() => handleQuickAdd('salvaguarda', btn.val)}
                      className="rounded-xl border border-slate-700 bg-slate-800/80 py-2 min-h-[40px] text-xs font-semibold text-slate-200 hover:bg-slate-700 hover:border-blue-400/50 transition active:scale-95 touch-manipulation"
                    >
                      {btn.label} {profile.currency === 'EUR' ? '€' : '$'}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'transfer' && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setTransferDirection('posToSal')}
                  className={`rounded-2xl border p-3 text-left transition-all touch-manipulation ${
                    transferDirection === 'posToSal'
                      ? 'border-cyan-400 bg-cyan-950/40 text-white'
                      : 'border-slate-800 bg-slate-900/60 text-slate-400 hover:border-slate-700'
                  }`}
                >
                  <p className="text-[10px] uppercase font-bold text-cyan-400">Origem ➔ Destino</p>
                  <p className="mt-1 text-xs font-semibold">POS ➔ Salvaguarda</p>
                  <p className="mt-0.5 text-[11px] text-slate-400">Guardar na reserva</p>
                </button>

                <button
                  type="button"
                  onClick={() => setTransferDirection('salToPos')}
                  className={`rounded-2xl border p-3 text-left transition-all touch-manipulation ${
                    transferDirection === 'salToPos'
                      ? 'border-blue-400 bg-blue-950/40 text-white'
                      : 'border-slate-800 bg-slate-900/60 text-slate-400 hover:border-slate-700'
                  }`}
                >
                  <p className="text-[10px] uppercase font-bold text-blue-400">Origem ➔ Destino</p>
                  <p className="mt-1 text-xs font-semibold">Salvaguarda ➔ POS</p>
                  <p className="mt-0.5 text-[11px] text-slate-400">Resgatar para saldo diário</p>
                </button>
              </div>

              <div className="rounded-2xl bg-slate-900/60 p-4 border border-slate-800">
                <div className="flex justify-between text-xs text-slate-400 mb-1">
                  <span>Montante a Transferir</span>
                  <span>
                    Disponível:{' '}
                    {formatCurrency(
                      transferDirection === 'posToSal' ? profile.saldoPos : profile.salvaguarda,
                      profile.currency
                    )}
                  </span>
                </div>
                <div className="relative mt-2">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-lg font-bold text-indigo-400">
                    {profile.currency === 'EUR' ? '€' : '$'}
                  </span>
                  <input
                    type="number"
                    step="0.01"
                    min="1"
                    max={transferDirection === 'posToSal' ? profile.saldoPos : profile.salvaguarda}
                    value={transferAmount}
                    onChange={(e) => setTransferAmount(e.target.value)}
                    className="w-full rounded-2xl bg-slate-950 border border-slate-700 pl-10 pr-4 py-3 min-h-[44px] text-xl font-mono-numeric font-bold text-white focus:border-indigo-400 focus:outline-none"
                    placeholder="0.00"
                    required
                  />
                </div>
              </div>
            </div>
          )}

          {/* Action Buttons */}
          <div className="mt-6 flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-2xl border border-slate-700 px-5 py-2.5 min-h-[44px] text-xs font-medium text-slate-300 hover:bg-slate-800 transition touch-manipulation"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="rounded-2xl bg-gradient-to-r from-cyan-500 to-blue-600 px-6 py-2.5 min-h-[44px] text-xs font-bold text-white shadow-lg shadow-cyan-500/25 hover:from-cyan-400 hover:to-blue-500 transition active:scale-95 touch-manipulation"
            >
              Guardar Alterações
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
