import React, { useState, useMemo, memo } from 'react';
import {
  ShoppingBag,
  Sparkles,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  HelpCircle,
  Edit2,
  Check,
  X,
  ArrowRight,
  TrendingDown,
  ShieldAlert,
  Sliders,
} from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import { formatCurrency } from '../lib/storage';

export const SmartPurchasingAdvisorComponent: React.FC = () => {
  const {
    saldoDigital,
    monthlyBudgetCeiling,
    budgetSpentPercentage,
    budgetRemaining,
    budgetTrafficLight,
    updateMonthlyBudgetCeiling,
    totalExpenseMonth,
    profile,
    privacyMode,
  } = useFinance();

  // Inline editing for monthly budget ceiling
  const [editingCeiling, setEditingCeiling] = useState(false);
  const [ceilingInput, setCeilingInput] = useState(monthlyBudgetCeiling.toString());

  // Test-Drive Simulator state
  const [showTestDrive, setShowTestDrive] = useState(false);
  const [testItemName, setTestItemName] = useState('Novo Portátil / Gadget');
  const [testItemPrice, setTestItemPrice] = useState('450');

  const handleSaveCeiling = () => {
    const val = parseFloat(ceilingInput);
    if (!isNaN(val) && val > 0) {
      updateMonthlyBudgetCeiling(val);
    }
    setEditingCeiling(false);
  };

  // Test-drive calculation
  const parsedPrice = parseFloat(testItemPrice) || 0;
  const resultingDigital = Math.max(0, Math.round((saldoDigital - parsedPrice) * 100) / 100);
  const isDeficit = parsedPrice > saldoDigital;
  const deficitAmount = isDeficit ? parsedPrice - saldoDigital : 0;

  // Impact level
  const simulationVerdict = useMemo(() => {
    if (parsedPrice <= 0) {
      return {
        level: 'neutral',
        title: 'Insere um valor para simular',
        description: 'Digita o custo do produto que pretendes adquirir para avaliar o impacto.',
        color: 'text-slate-400',
        bg: 'bg-slate-900',
        border: 'border-slate-800',
      };
    }
    if (isDeficit) {
      return {
        level: 'critical',
        title: '🔴 Risco Crítico: Ultrapassa o Saldo Digital',
        description: `Esta compra consumirá todo o teu saldo digital e exigirá retirar ${formatCurrency(deficitAmount, profile.currency)} da tua Salvaguarda!`,
        color: 'text-rose-300',
        bg: 'bg-rose-950/40',
        border: 'border-rose-500/50',
      };
    }
    if (resultingDigital < saldoDigital * 0.3 || resultingDigital < 200) {
      return {
        level: 'warning',
        title: '🟡 Atenção: Liquidez Muito Reduzida',
        description: 'Podes comprar, mas ficarás com pouca margem operacional no dia a dia antes do próximo vencimento.',
        color: 'text-amber-300',
        bg: 'bg-amber-950/40',
        border: 'border-amber-500/50',
      };
    }
    return {
      level: 'safe',
      title: '🟢 Compra Segura & Confortável',
      description: `O teu saldo digital absorve a compra com folga, mantendo ${formatCurrency(resultingDigital, profile.currency)} disponíveis.`,
      color: 'text-emerald-300',
      bg: 'bg-emerald-950/40',
      border: 'border-emerald-500/50',
    };
  }, [parsedPrice, isDeficit, resultingDigital, saldoDigital, deficitAmount, profile.currency]);

  return (
    <div className="rounded-3xl glass-panel p-4 sm:p-5 border-cyan-500/25 space-y-4 transform-gpu">
      {/* TOP HEADER: INDICADOR "POSSO COMPRAR?" */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-800/80 pb-4">
        <div className="flex items-center gap-3">
          {/* Visual Traffic Light Lamp */}
          <div
            className={`flex h-12 w-12 items-center justify-center rounded-2xl border transition-all shrink-0 ${
              budgetTrafficLight === 'green'
                ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-400 shadow-lg shadow-emerald-500/20'
                : budgetTrafficLight === 'yellow'
                ? 'bg-amber-500/20 border-amber-500/50 text-amber-400 shadow-lg shadow-amber-500/20'
                : 'bg-rose-500/20 border-rose-500/50 text-rose-400 shadow-lg shadow-rose-500/25 animate-pulse'
            }`}
          >
            {budgetTrafficLight === 'green' ? (
              <CheckCircle2 className="w-6 h-6" />
            ) : budgetTrafficLight === 'yellow' ? (
              <AlertTriangle className="w-6 h-6" />
            ) : (
              <XCircle className="w-6 h-6" />
            )}
          </div>

          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Indicador Inteligente
              </span>
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-black border uppercase ${
                  budgetTrafficLight === 'green'
                    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                    : budgetTrafficLight === 'yellow'
                    ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                    : 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                }`}
              >
                {budgetTrafficLight === 'green'
                  ? '🟢 Posso Comprar'
                  : budgetTrafficLight === 'yellow'
                  ? '🟡 Atenção'
                  : '🔴 Limite Atingido'}
              </span>
            </div>

            <h3 className="text-sm sm:text-base font-bold text-white mt-0.5">
              {budgetTrafficLight === 'green'
                ? 'Orçamento Confortável: Podes fazer compras normais sem preocupações.'
                : budgetTrafficLight === 'yellow'
                ? `Atenção: Atingiste ${budgetSpentPercentage}% do teu teto mensal. Modera gastos supérfluos.`
                : `Stop! Excedeste o teu teto mensal de despesas em ${formatCurrency(Math.abs(budgetRemaining), profile.currency)}.`}
            </h3>
          </div>
        </div>

        {/* Ceiling limit & Test-drive trigger button */}
        <div className="flex flex-wrap items-center gap-2">
          {editingCeiling ? (
            <div className="flex items-center gap-1.5 animate-fadeIn">
              <input
                type="number"
                step="50"
                value={ceilingInput}
                onChange={(e) => setCeilingInput(e.target.value)}
                className="w-24 rounded-xl bg-slate-900 border border-cyan-400 px-2.5 py-1.5 text-xs font-mono-numeric font-bold text-white focus:outline-none min-h-[38px]"
                autoFocus
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleSaveCeiling();
                  if (e.key === 'Escape') setEditingCeiling(false);
                }}
              />
              <button
                type="button"
                onClick={handleSaveCeiling}
                className="rounded-xl bg-cyan-500 p-2 text-slate-950 font-bold active:scale-95"
              >
                <Check className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setEditingCeiling(false)}
                className="rounded-xl bg-slate-800 p-2 text-slate-400"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => {
                setCeilingInput(monthlyBudgetCeiling.toString());
                setEditingCeiling(true);
              }}
              className="flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900/90 px-3 py-1.5 text-xs text-slate-300 hover:text-white transition active:scale-95"
              title="Ajustar teto mensal de despesas"
            >
              <Sliders className="w-3.5 h-3.5 text-cyan-400" />
              <span>Teto: <strong>{formatCurrency(monthlyBudgetCeiling, profile.currency)}</strong></span>
              <Edit2 className="w-3 h-3 opacity-60" />
            </button>
          )}

          <button
            type="button"
            onClick={() => setShowTestDrive(!showTestDrive)}
            className={`flex items-center gap-1.5 rounded-xl px-3.5 py-2 min-h-[38px] text-xs font-bold transition active:scale-95 shadow-md ${
              showTestDrive
                ? 'bg-cyan-500 text-slate-950 font-black shadow-cyan-500/25'
                : 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white hover:from-blue-500 hover:to-indigo-500'
            }`}
          >
            <ShoppingBag className="w-4 h-4" />
            <span>{showTestDrive ? 'Fechar Test-Drive' : 'E se eu comprar...?'}</span>
          </button>
        </div>
      </div>

      {/* PROGRESS TRACKER FOR MONTHLY SPENDING */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
        <div className="rounded-2xl bg-slate-900/70 border border-slate-800 p-3">
          <span className="text-slate-400">Total Gasto no Mês:</span>
          <p className="text-base sm:text-lg font-black font-mono-numeric text-white mt-0.5">
            {privacyMode ? '••••' : formatCurrency(totalExpenseMonth, profile.currency)}
          </p>
        </div>

        <div className="rounded-2xl bg-slate-900/70 border border-slate-800 p-3">
          <span className="text-slate-400">Percentagem do Teto:</span>
          <p
            className={`text-base sm:text-lg font-black font-mono-numeric mt-0.5 ${
              budgetTrafficLight === 'green'
                ? 'text-emerald-400'
                : budgetTrafficLight === 'yellow'
                ? 'text-amber-400'
                : 'text-rose-400'
            }`}
          >
            {budgetSpentPercentage}%
          </p>
        </div>

        <div className="rounded-2xl bg-slate-900/70 border border-slate-800 p-3">
          <span className="text-slate-400">Margem Restante:</span>
          <p
            className={`text-base sm:text-lg font-black font-mono-numeric mt-0.5 ${
              budgetRemaining >= 0 ? 'text-cyan-300' : 'text-rose-400'
            }`}
          >
            {privacyMode ? '••••' : formatCurrency(budgetRemaining, profile.currency)}
          </p>
        </div>
      </div>

      {/* TEST-DRIVE DE EQUIPAMENTO ("E se eu comprar...?") EXPANDED CARD */}
      {showTestDrive && (
        <div className="mt-3 rounded-2xl bg-[#091124] border border-cyan-500/40 p-4 sm:p-5 shadow-2xl animate-fadeIn space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-cyan-400" />
              <h4 className="text-xs sm:text-sm font-bold text-white">
                Test-Drive de Equipamento & Compras Futuras
              </h4>
            </div>
            <span className="text-[11px] text-cyan-300 font-semibold">Simulação Pré-Compra em Tempo Real</span>
          </div>

          {/* Input Controls */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-400">O que pretendes comprar?</label>
              <input
                type="text"
                value={testItemName}
                onChange={(e) => setTestItemName(e.target.value)}
                placeholder="Ex: Novo Smartphone, Monitor 4K, Cadeira..."
                className="mt-1 w-full rounded-xl bg-slate-900 border border-slate-700 px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-400"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-400">Valor Pretendido (€)</label>
              <div className="relative mt-1">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">€</span>
                <input
                  type="number"
                  step="10"
                  min="1"
                  value={testItemPrice}
                  onChange={(e) => setTestItemPrice(e.target.value)}
                  placeholder="0.00"
                  className="w-full rounded-xl bg-slate-900 border border-slate-700 pl-7 pr-3 py-2 text-xs font-mono-numeric font-bold text-white focus:outline-none focus:border-cyan-400"
                />
              </div>
            </div>
          </div>

          {/* Comparative Simulation Result */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
            <div className="rounded-xl bg-slate-900/90 border border-slate-800 p-3">
              <span className="text-[11px] text-slate-400">Saldo Digital Atual</span>
              <p className="text-base font-black font-mono-numeric text-cyan-300 mt-1">
                {formatCurrency(saldoDigital, profile.currency)}
              </p>
            </div>

            <div className="rounded-xl bg-slate-900/90 border border-slate-800 p-3 flex flex-col justify-center items-center text-center">
              <span className="text-[10px] text-slate-400 uppercase font-bold">Dedução Simulada</span>
              <div className="flex items-center gap-1 text-rose-400 font-mono-numeric font-bold text-sm mt-0.5">
                <TrendingDown className="w-3.5 h-3.5" />
                <span>- {formatCurrency(parsedPrice, profile.currency)}</span>
              </div>
            </div>

            <div className={`rounded-xl border p-3 ${isDeficit ? 'bg-rose-950/40 border-rose-500/50' : 'bg-slate-900/90 border-slate-800'}`}>
              <span className="text-[11px] text-slate-400">Saldo Digital Resultante</span>
              <p className={`text-base font-black font-mono-numeric mt-1 ${isDeficit ? 'text-rose-400' : 'text-emerald-300'}`}>
                {formatCurrency(resultingDigital, profile.currency)}
              </p>
            </div>
          </div>

          {/* Simulator Verdict Card */}
          <div className={`rounded-2xl p-3.5 border ${simulationVerdict.bg} ${simulationVerdict.border} flex items-start gap-3`}>
            {simulationVerdict.level === 'critical' ? (
              <ShieldAlert className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
            ) : simulationVerdict.level === 'warning' ? (
              <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
            ) : (
              <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
            )}
            <div className="text-xs space-y-1">
              <p className={`font-bold text-sm ${simulationVerdict.color}`}>
                {simulationVerdict.title}
              </p>
              <p className="text-slate-300 leading-relaxed">
                {simulationVerdict.description}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export const SmartPurchasingAdvisor = memo(SmartPurchasingAdvisorComponent);
