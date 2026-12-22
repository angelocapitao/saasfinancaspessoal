import React, { useState, useMemo, memo, useEffect } from 'react';
import {
  ShoppingBag,
  CheckCircle2,
  AlertTriangle,
  Calendar,
  Shield,
  TrendingUp,
  RotateCcw,
  Sparkles,
  ArrowRight,
  Wallet,
  Coins,
  Check,
} from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import { formatCurrency } from '../lib/storage';

interface SimulationState {
  productName: string;
  tranche1: number;
  tranche2: number;
  productCost: number;
  salvaguardaOpcional: number;
}

const STORAGE_KEY = 'sasfinancas_acquisitions_sim_v1';

export const AcquisitionsSimulatorComponent: React.FC = () => {
  const { profile, privacyMode, salvaguardaTarget } = useFinance();

  // Load from localStorage or initialize with sensible defaults
  const [simState, setSimState] = useState<SimulationState>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        return {
          productName: parsed.productName ?? 'Objetivo a 2 Meses',
          tranche1: Number(parsed.tranche1) >= 0 ? Number(parsed.tranche1) : 800,
          tranche2: Number(parsed.tranche2) >= 0 ? Number(parsed.tranche2) : 750,
          productCost: Number(parsed.productCost) >= 0 ? Number(parsed.productCost) : 1200,
          salvaguardaOpcional: Number(parsed.salvaguardaOpcional) >= 0 ? Number(parsed.salvaguardaOpcional) : 200,
        };
      }
    } catch (e) {
      console.warn('Erro ao carregar simulador de aquisições:', e);
    }
    return {
      productName: 'Objetivo a 2 Meses',
      tranche1: 800,
      tranche2: 750,
      productCost: 1200,
      salvaguardaOpcional: 200,
    };
  });

  // Save to localStorage whenever state changes
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(simState));
    } catch {}
  }, [simState]);

  const { productName, tranche1, tranche2, productCost, salvaguardaOpcional } = simState;

  // Real-time calculations
  const totalPrevisto = useMemo(() => {
    return Math.max(0, tranche1 + tranche2);
  }, [tranche1, tranche2]);

  const totalNecessario = useMemo(() => {
    return Math.max(0, productCost + salvaguardaOpcional);
  }, [productCost, salvaguardaOpcional]);

  const diffPosProduct = useMemo(() => {
    return totalPrevisto - productCost;
  }, [totalPrevisto, productCost]);

  const saldoResidual = useMemo(() => {
    return totalPrevisto - totalNecessario;
  }, [totalPrevisto, totalNecessario]);

  // Cenário A (Sucesso) vs Cenário B (Insuficiente)
  const isViable = useMemo(() => {
    return diffPosProduct >= salvaguardaOpcional;
  }, [diffPosProduct, salvaguardaOpcional]);

  const shortfall = useMemo(() => {
    return Math.max(0, totalNecessario - totalPrevisto);
  }, [totalNecessario, totalPrevisto]);

  // Percentages for visual allocation bar
  const { productPercent, salvaguardaPercent, residualPercent } = useMemo(() => {
    if (totalPrevisto <= 0) return { productPercent: 0, salvaguardaPercent: 0, residualPercent: 0 };
    const pPct = Math.min(100, Math.round((productCost / totalPrevisto) * 100));
    const sPct = Math.min(100 - pPct, Math.round((salvaguardaOpcional / totalPrevisto) * 100));
    const rPct = Math.max(0, 100 - pPct - sPct);
    return { productPercent: pPct, salvaguardaPercent: sPct, residualPercent: rPct };
  }, [totalPrevisto, productCost, salvaguardaOpcional]);

  const handleReset = () => {
    setSimState({
      productName: '',
      tranche1: 0,
      tranche2: 0,
      productCost: 0,
      salvaguardaOpcional: 0,
    });
  };

  const handleApplySalvaguardaTarget = () => {
    setSimState((prev) => ({
      ...prev,
      salvaguardaOpcional: salvaguardaTarget > 0 ? salvaguardaTarget : 200,
    }));
  };

  return (
    <div className="space-y-5 sm:space-y-6 transform-gpu animate-fadeIn">
      {/* Header Banner */}
      <div className="rounded-3xl glass-panel p-4 sm:p-6 border-cyan-500/25 relative overflow-hidden">
        <div className="absolute -right-12 -top-12 h-44 w-44 rounded-full bg-cyan-500/10 blur-3xl pointer-events-none" />

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800/80 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-tr from-cyan-500/20 to-blue-500/20 border border-cyan-500/40 text-cyan-400 shadow-lg shadow-cyan-500/10 shrink-0">
              <ShoppingBag className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-bold text-white">
                  Simulador de Aquisições (2 Tranches)
                </h2>
                <span className="rounded-md bg-cyan-500/15 px-2 py-0.5 text-[10px] font-extrabold text-cyan-300 border border-cyan-500/30">
                  Planeamento a 2 Meses
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Avalie a viabilidade de compras e metas futuras com receitas diferidas a 2 meses
              </p>
            </div>
          </div>

          <button
            onClick={handleReset}
            className="flex items-center gap-1.5 rounded-2xl border border-slate-700/80 bg-slate-900/90 px-3.5 py-2 min-h-[40px] text-xs font-semibold text-slate-300 hover:text-white hover:border-slate-600 transition active:scale-95 touch-manipulation self-start sm:self-auto"
            title="Limpar todos os campos"
          >
            <RotateCcw className="w-3.5 h-3.5 text-slate-400" />
            <span>Limpar Valores</span>
          </button>
        </div>

        {/* Form Inputs Grid */}
        <div className="mt-5 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
          {/* Campo 1: Tranche Mês 1 */}
          <div className="rounded-2xl bg-slate-900/75 p-4 border border-slate-800 space-y-2.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-cyan-400" />
                <span>Tranche Mês 1</span>
              </label>
              <span className="text-[10px] font-bold text-cyan-400 bg-cyan-950/60 border border-cyan-500/30 px-1.5 py-0.5 rounded">
                Receita 1
              </span>
            </div>

            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-bold text-slate-400">
                {profile.currency === 'EUR' ? '€' : '$'}
              </span>
              <input
                type="number"
                min="0"
                step="25"
                value={tranche1 === 0 ? '' : tranche1}
                placeholder="0.00"
                onChange={(e) =>
                  setSimState((prev) => ({
                    ...prev,
                    tranche1: Math.max(0, parseFloat(e.target.value) || 0),
                  }))
                }
                className="w-full rounded-2xl bg-slate-950 border border-cyan-500/30 pl-8 pr-4 py-2.5 text-base font-mono-numeric font-bold text-white focus:outline-none focus:border-cyan-400 min-h-[44px]"
              />
            </div>
            <p className="text-[11px] text-slate-400">Receita estimada para o 1º mês</p>
          </div>

          {/* Campo 2: Tranche Mês 2 */}
          <div className="rounded-2xl bg-slate-900/75 p-4 border border-slate-800 space-y-2.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-blue-400" />
                <span>Tranche Mês 2</span>
              </label>
              <span className="text-[10px] font-bold text-blue-400 bg-blue-950/60 border border-blue-500/30 px-1.5 py-0.5 rounded">
                Receita 2
              </span>
            </div>

            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-bold text-slate-400">
                {profile.currency === 'EUR' ? '€' : '$'}
              </span>
              <input
                type="number"
                min="0"
                step="25"
                value={tranche2 === 0 ? '' : tranche2}
                placeholder="0.00"
                onChange={(e) =>
                  setSimState((prev) => ({
                    ...prev,
                    tranche2: Math.max(0, parseFloat(e.target.value) || 0),
                  }))
                }
                className="w-full rounded-2xl bg-slate-950 border border-blue-500/30 pl-8 pr-4 py-2.5 text-base font-mono-numeric font-bold text-white focus:outline-none focus:border-blue-400 min-h-[44px]"
              />
            </div>
            <p className="text-[11px] text-slate-400">Receita estimada para o 2º mês</p>
          </div>

          {/* Campo 3: Valor do Produto / Objetivo */}
          <div className="rounded-2xl bg-slate-900/75 p-4 border border-slate-800 space-y-2.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                <ShoppingBag className="w-3.5 h-3.5 text-amber-400" />
                <span>Valor do Produto</span>
              </label>
              <span className="text-[10px] font-bold text-amber-400 bg-amber-950/60 border border-amber-500/30 px-1.5 py-0.5 rounded">
                Custo
              </span>
            </div>

            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-bold text-slate-400">
                {profile.currency === 'EUR' ? '€' : '$'}
              </span>
              <input
                type="number"
                min="0"
                step="25"
                value={productCost === 0 ? '' : productCost}
                placeholder="0.00"
                onChange={(e) =>
                  setSimState((prev) => ({
                    ...prev,
                    productCost: Math.max(0, parseFloat(e.target.value) || 0),
                  }))
                }
                className="w-full rounded-2xl bg-slate-950 border border-amber-500/30 pl-8 pr-4 py-2.5 text-base font-mono-numeric font-bold text-white focus:outline-none focus:border-amber-400 min-h-[44px]"
              />
            </div>
            <input
              type="text"
              value={productName}
              placeholder="Nome (ex: Telemóvel, PC, Férias)"
              onChange={(e) =>
                setSimState((prev) => ({
                  ...prev,
                  productName: e.target.value,
                }))
              }
              className="w-full rounded-xl bg-slate-950 border border-slate-800 px-3 py-1.5 text-xs text-slate-300 placeholder:text-slate-600 focus:outline-none focus:border-slate-700"
            />
          </div>

          {/* Campo 4: Valor da Salvaguarda Opcional */}
          <div className="rounded-2xl bg-slate-900/75 p-4 border border-slate-800 space-y-2.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                <Shield className="w-3.5 h-3.5 text-emerald-400" />
                <span>Salvaguarda Opcional</span>
              </label>
              <span className="text-[10px] font-bold text-emerald-400 bg-emerald-950/60 border border-emerald-500/30 px-1.5 py-0.5 rounded">
                Reserva
              </span>
            </div>

            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-bold text-slate-400">
                {profile.currency === 'EUR' ? '€' : '$'}
              </span>
              <input
                type="number"
                min="0"
                step="25"
                value={salvaguardaOpcional === 0 ? '' : salvaguardaOpcional}
                placeholder="0.00 (Opcional)"
                onChange={(e) =>
                  setSimState((prev) => ({
                    ...prev,
                    salvaguardaOpcional: Math.max(0, parseFloat(e.target.value) || 0),
                  }))
                }
                className="w-full rounded-2xl bg-slate-950 border border-emerald-500/30 pl-8 pr-4 py-2.5 text-base font-mono-numeric font-bold text-white focus:outline-none focus:border-emerald-400 min-h-[44px]"
              />
            </div>

            <div className="flex items-center gap-2 pt-0.5">
              <button
                type="button"
                onClick={() => setSimState((prev) => ({ ...prev, salvaguardaOpcional: 0 }))}
                className={`text-[10px] font-semibold px-2 py-0.5 rounded-lg border transition active:scale-95 touch-manipulation ${
                  salvaguardaOpcional === 0
                    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                    : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-white'
                }`}
              >
                0 € (Sem Reserva)
              </button>

              {salvaguardaTarget > 0 && (
                <button
                  type="button"
                  onClick={handleApplySalvaguardaTarget}
                  className="text-[10px] font-semibold px-2 py-0.5 rounded-lg bg-slate-950 text-cyan-300 border border-slate-800 hover:border-cyan-500/40 transition active:scale-95 touch-manipulation truncate"
                  title={`Usar a tua meta de salvaguarda (${formatCurrency(salvaguardaTarget, profile.currency)})`}
                >
                  Usar Meta ({formatCurrency(salvaguardaTarget, profile.currency)})
                </button>
              )}
            </div>
          </div>
        </div>

        {/* KPI Mini Summary Row */}
        <div className="mt-5 pt-4 border-t border-slate-800/80 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <div className="rounded-xl bg-slate-950/70 p-2.5 border border-slate-800">
            <span className="text-[11px] text-slate-400">Total Previsto (2 Meses):</span>
            <p className="mt-0.5 text-base font-bold font-mono-numeric text-cyan-300">
              {privacyMode ? '••••' : formatCurrency(totalPrevisto, profile.currency)}
            </p>
          </div>

          <div className="rounded-xl bg-slate-950/70 p-2.5 border border-slate-800">
            <span className="text-[11px] text-slate-400">Custo do Produto:</span>
            <p className="mt-0.5 text-base font-bold font-mono-numeric text-amber-300">
              {privacyMode ? '••••' : formatCurrency(productCost, profile.currency)}
            </p>
          </div>

          <div className="rounded-xl bg-slate-950/70 p-2.5 border border-slate-800">
            <span className="text-[11px] text-slate-400">Salvaguarda Alocada:</span>
            <p className="mt-0.5 text-base font-bold font-mono-numeric text-emerald-300">
              {privacyMode ? '••••' : formatCurrency(salvaguardaOpcional, profile.currency)}
            </p>
          </div>

          <div className="rounded-xl bg-slate-950/70 p-2.5 border border-slate-800">
            <span className="text-[11px] text-slate-400">Total Necessário:</span>
            <p className="mt-0.5 text-base font-bold font-mono-numeric text-white">
              {privacyMode ? '••••' : formatCurrency(totalNecessario, profile.currency)}
            </p>
          </div>
        </div>
      </div>

      {/* RESULTADO VISUAL EM TEMPO REAL: CENÁRIO A vs CENÁRIO B */}
      <div
        className={`rounded-3xl p-5 sm:p-6 border transition-all duration-300 backdrop-blur-xl shadow-2xl relative overflow-hidden ${
          isViable
            ? 'border-emerald-500/40 bg-gradient-to-br from-emerald-950/30 via-slate-900/85 to-[#0b1329] shadow-emerald-500/10'
            : 'border-rose-500/40 bg-gradient-to-br from-rose-950/30 via-slate-900/85 to-[#0b1329] shadow-rose-500/10'
        }`}
      >
        <div
          className={`absolute -right-12 -top-12 h-44 w-44 rounded-full blur-3xl pointer-events-none ${
            isViable ? 'bg-emerald-500/15' : 'bg-rose-500/15'
          }`}
        />

        {/* Top Result Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800/80 pb-4">
          <div className="flex items-center gap-3">
            <div
              className={`flex h-11 w-11 items-center justify-center rounded-2xl shrink-0 shadow-lg ${
                isViable
                  ? 'bg-emerald-500/20 border border-emerald-500/50 text-emerald-400 shadow-emerald-500/20'
                  : 'bg-rose-500/20 border border-rose-500/50 text-rose-400 shadow-rose-500/20'
              }`}
            >
              {isViable ? (
                <CheckCircle2 className="w-6 h-6 animate-pulse" />
              ) : (
                <AlertTriangle className="w-6 h-6 animate-bounce" />
              )}
            </div>

            <div>
              <div className="flex items-center gap-2">
                <span
                  className={`text-xs font-black uppercase tracking-wider px-2 py-0.5 rounded-md border ${
                    isViable
                      ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                      : 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                  }`}
                >
                  {isViable ? '🟢 Cenário A: Viabilidade Aprovada' : '🔴 Cenário B: Saldo Insuficiente'}
                </span>
              </div>
              <h3 className="text-sm sm:text-base font-bold text-white mt-1">
                {productName ? `Análise para: "${productName}"` : 'Análise de Viabilidade da Aquisição'}
              </h3>
            </div>
          </div>

          {/* Residual/Shortfall Badge */}
          <div
            className={`self-start sm:self-auto rounded-2xl px-4 py-2 border font-mono-numeric font-bold text-sm sm:text-base ${
              isViable
                ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-300'
                : 'bg-rose-950/60 border-rose-500/40 text-rose-300'
            }`}
          >
            {isViable ? (
              <span>Sobra Livre: +{privacyMode ? '••••' : formatCurrency(saldoResidual, profile.currency)}</span>
            ) : (
              <span>Défice: -{privacyMode ? '••••' : formatCurrency(shortfall, profile.currency)}</span>
            )}
          </div>
        </div>

        {/* Dynamic Highlight Phrase */}
        <div className="mt-4 rounded-2xl bg-slate-950/80 border border-slate-800 p-4 shadow-inner">
          {isViable ? (
            <div className="flex items-start gap-3">
              <Sparkles className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <p className="text-sm sm:text-base font-bold text-emerald-300">
                  {salvaguardaOpcional > 0
                    ? 'Consegues comprar o produto e garantir a tua salvaguarda!'
                    : 'Consegues comprar o produto com sucesso!'}
                </p>
                <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                  As receitas das duas tranches totalizam{' '}
                  <strong className="text-white font-mono-numeric">
                    {formatCurrency(totalPrevisto, profile.currency)}
                  </strong>
                  , permitindo pagar a compra de{' '}
                  <strong className="text-amber-300 font-mono-numeric">
                    {formatCurrency(productCost, profile.currency)}
                  </strong>
                  {salvaguardaOpcional > 0 && (
                    <>
                      , reservar a salvaguarda de{' '}
                      <strong className="text-emerald-300 font-mono-numeric">
                        {formatCurrency(salvaguardaOpcional, profile.currency)}
                      </strong>
                    </>
                  )}{' '}
                  e ainda ter uma margem livre de{' '}
                  <strong className="text-cyan-300 font-mono-numeric">
                    {formatCurrency(saldoResidual, profile.currency)}
                  </strong>
                  .
                </p>
              </div>
            </div>
          ) : (
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
              <div>
                <p className="text-sm sm:text-base font-bold text-rose-300">
                  Faltam {privacyMode ? '••••' : formatCurrency(shortfall, profile.currency)} para conseguires comprar o produto e manter a salvaguarda pretendida.
                </p>
                <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                  {totalPrevisto < productCost ? (
                    <>
                      As duas tranches somam{' '}
                      <strong className="text-white font-mono-numeric">
                        {formatCurrency(totalPrevisto, profile.currency)}
                      </strong>
                      , não atingindo sequer o valor do produto (faltam{' '}
                      <strong className="text-rose-400 font-mono-numeric">
                        {formatCurrency(productCost - totalPrevisto, profile.currency)}
                      </strong>{' '}
                      apenas para o item).
                    </>
                  ) : (
                    <>
                      Consegues pagar o valor do produto, mas a reserva de salvaguarda ficaria reduzida para{' '}
                      <strong className="text-amber-300 font-mono-numeric">
                        {formatCurrency(diffPosProduct, profile.currency)}
                      </strong>{' '}
                      em vez dos{' '}
                      <strong className="text-white font-mono-numeric">
                        {formatCurrency(salvaguardaOpcional, profile.currency)}
                      </strong>{' '}
                      pretendidos.
                    </>
                  )}
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Visual Allocation Bar */}
        <div className="mt-5 space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-400">
            <span>Alocação das Tranches ({formatCurrency(totalPrevisto, profile.currency)})</span>
            <span className="font-mono-numeric text-white">
              {isViable ? '100% Coberto' : `${totalNecessario > 0 ? Math.round((totalPrevisto / totalNecessario) * 100) : 0}% Coberto`}
            </span>
          </div>

          <div className="h-4 w-full rounded-full bg-slate-950 overflow-hidden border border-slate-800 flex p-0.5">
            {productPercent > 0 && (
              <div
                className="h-full rounded-l-full bg-amber-500/90 transition-all duration-500"
                style={{ width: `${productPercent}%` }}
                title={`Produto: ${productPercent}% (${formatCurrency(productCost, profile.currency)})`}
              />
            )}
            {salvaguardaPercent > 0 && (
              <div
                className={`h-full bg-emerald-500/90 transition-all duration-500 ${
                  productPercent === 0 ? 'rounded-l-full' : ''
                } ${residualPercent === 0 ? 'rounded-r-full' : ''}`}
                style={{ width: `${salvaguardaPercent}%` }}
                title={`Salvaguarda: ${salvaguardaPercent}% (${formatCurrency(salvaguardaOpcional, profile.currency)})`}
              />
            )}
            {residualPercent > 0 && (
              <div
                className="h-full rounded-r-full bg-cyan-400/90 transition-all duration-500"
                style={{ width: `${residualPercent}%` }}
                title={`Margem Livre: ${residualPercent}% (${formatCurrency(saldoResidual, profile.currency)})`}
              />
            )}
          </div>

          <div className="flex flex-wrap items-center gap-4 text-[11px] text-slate-400 pt-1 font-mono-numeric">
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-amber-400" />
              Produto: {formatCurrency(productCost, profile.currency)} ({productPercent}%)
            </span>
            {salvaguardaOpcional > 0 && (
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-emerald-400" />
                Salvaguarda: {formatCurrency(salvaguardaOpcional, profile.currency)} ({salvaguardaPercent}%)
              </span>
            )}
            {saldoResidual > 0 && (
              <span className="flex items-center gap-1.5 text-cyan-300 font-semibold">
                <span className="h-2 w-2 rounded-full bg-cyan-400" />
                Margem Livre: +{formatCurrency(saldoResidual, profile.currency)} ({residualPercent}%)
              </span>
            )}
          </div>
        </div>

        {/* 2-Month Timeline Steps */}
        <div className="mt-6 pt-5 border-t border-slate-800/80">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3 flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5 text-cyan-400" />
            <span>Plano de Execução a 2 Meses</span>
          </h4>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* Passo Mês 1 */}
            <div className="rounded-2xl bg-slate-950/70 p-3.5 border border-slate-800 space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-white flex items-center gap-1.5">
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-cyan-500/20 text-cyan-300 text-[10px] font-black border border-cyan-500/40">
                    1
                  </span>
                  Mês 1 (Entrada da Tranche 1)
                </span>
                <span className="font-mono-numeric font-bold text-cyan-400">
                  +{formatCurrency(tranche1, profile.currency)}
                </span>
              </div>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                Recebes a primeira tranche. Podes guardar este montante na Salvaguarda ou no Saldo POS
                enquanto aguardas pela segunda tranche.
              </p>
            </div>

            {/* Passo Mês 2 */}
            <div
              className={`rounded-2xl p-3.5 border space-y-1.5 ${
                isViable
                  ? 'bg-slate-950/70 border-emerald-500/30'
                  : 'bg-slate-950/70 border-rose-500/30'
              }`}
            >
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-white flex items-center gap-1.5">
                  <span
                    className={`flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-black border ${
                      isViable
                        ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                        : 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                    }`}
                  >
                    2
                  </span>
                  Mês 2 (Compra & Conclusão)
                </span>
                <span
                  className={`font-mono-numeric font-bold ${
                    isViable ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  +{formatCurrency(tranche2, profile.currency)}
                </span>
              </div>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                {isViable ? (
                  <>
                    Com a soma de{' '}
                    <strong className="text-white font-mono-numeric">
                      {formatCurrency(totalPrevisto, profile.currency)}
                    </strong>
                    , compras o produto de{' '}
                    <strong className="text-amber-300 font-mono-numeric">
                      {formatCurrency(productCost, profile.currency)}
                    </strong>
                    , preservas a salvaguarda e manténs{' '}
                    <strong className="text-cyan-300 font-mono-numeric">
                      +{formatCurrency(saldoResidual, profile.currency)}
                    </strong>{' '}
                    livres.
                  </>
                ) : (
                  <>
                    A soma das 2 tranches não atinge o total pretendido. Precisas de obter mais{' '}
                    <strong className="text-rose-300 font-mono-numeric">
                      +{formatCurrency(shortfall, profile.currency)}
                    </strong>{' '}
                    (ou ~{formatCurrency(shortfall / 2, profile.currency)} extra em cada mês) para fechar o plano.
                  </>
                )}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export const AcquisitionsSimulator = memo(AcquisitionsSimulatorComponent);
