import React, { useState, useMemo, memo } from 'react';
import {
  Sparkles,
  Eye,
  EyeOff,
  TrendingUp,
  BarChart3,
  Calendar,
  Layers,
} from 'lucide-react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import { useFinance } from '../context/FinanceContext';
import { formatCurrency } from '../lib/storage';

const CustomTooltip = memo(({ active, payload, label, currency, privacyMode }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="rounded-2xl border border-cyan-500/30 bg-[#0c1427]/95 p-3.5 shadow-2xl backdrop-blur-md transform-gpu pointer-events-none">
        <p className="text-xs font-bold text-white border-b border-slate-800 pb-1 mb-2">{label}</p>
        <div className="space-y-1 text-xs">
          {payload.map((entry: any, index: number) => (
            <div key={`item-${index}`} className="flex items-center justify-between gap-4 font-mono-numeric">
              <span className="flex items-center gap-1" style={{ color: entry.color }}>
                <span className="h-2 w-2 rounded-full" style={{ backgroundColor: entry.color }} />
                {entry.name}:
              </span>
              <span className="font-bold text-white">
                {privacyMode ? '••••' : formatCurrency(entry.value, currency)}
              </span>
            </div>
          ))}
        </div>
      </div>
    );
  }
  return null;
});
CustomTooltip.displayName = 'WealthCustomTooltip';

export const WealthSimulatorComponent: React.FC = () => {
  const { metaReal, profile, privacyMode } = useFinance();

  const [monthlyContribution, setMonthlyContribution] = useState<number>(
    profile.monthlySavingsTarget > 0 ? profile.monthlySavingsTarget : 250
  );
  const [annualRate, setAnnualRate] = useState<number>(7.5);
  const [horizonYears, setHorizonYears] = useState<number>(10);
  const [showChart, setShowChart] = useState<boolean>(true);

  // Calculate compounding month by month
  const projectionData = useMemo(() => {
    const data = [];
    const monthlyRate = Math.pow(1 + Math.max(0, annualRate) / 100, 1 / 12) - 1;

    const totalMonths = Math.max(1, horizonYears) * 12;
    const stepInterval = horizonYears <= 3 ? 1 : horizonYears <= 10 ? 6 : 12;

    for (let m = 0; m <= totalMonths; m += stepInterval) {
      const yearLabel = m === 0 ? 'Atual' : `Ano ${(m / 12).toFixed(m % 12 === 0 ? 0 : 1)}`;

      let tempBalance = metaReal;
      let tempInvested = metaReal;
      for (let step = 1; step <= m; step++) {
        tempBalance = tempBalance * (1 + monthlyRate) + monthlyContribution;
        tempInvested += monthlyContribution;
      }

      data.push({
        label: yearLabel,
        year: (m / 12).toFixed(1),
        month: m,
        'Capital Aportado': Math.round(tempInvested),
        'Juros Compostos / Lucro': Math.max(0, Math.round(tempBalance - tempInvested)),
        'Património Total': Math.round(tempBalance),
      });
    }

    return data;
  }, [metaReal, monthlyContribution, annualRate, horizonYears]);

  const finalResult = projectionData[projectionData.length - 1];

  return (
    <div className="space-y-5 transform-gpu">
      {/* Simulation Controls Card */}
      <div className="rounded-3xl glass-panel p-4 sm:p-6 border-cyan-500/20">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800/80 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 shrink-0">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-bold text-white">Simulador de Projeção & Liberdade Financeira</h2>
              <p className="text-xs text-slate-400">
                Edição numérica direta e cálculo de juros compostos em tempo real
              </p>
            </div>
          </div>

          {/* Toggle Visual Chart Button */}
          <button
            onClick={() => setShowChart((prev) => !prev)}
            className="flex items-center gap-2 rounded-2xl border border-slate-700 bg-slate-900 px-3.5 py-2 min-h-[40px] text-xs font-semibold text-slate-300 hover:text-white hover:border-cyan-500/40 transition active:scale-95 touch-manipulation self-start sm:self-auto"
          >
            {showChart ? (
              <>
                <EyeOff className="w-4 h-4 text-slate-400" />
                <span>Ocultar Gráfico Visual</span>
              </>
            ) : (
              <>
                <Eye className="w-4 h-4 text-cyan-400" />
                <span className="text-cyan-300 font-bold">Mostrar Gráfico Visual</span>
              </>
            )}
          </button>
        </div>

        {/* Direct Numeric Input and Sliders Grid */}
        <div className="mt-5 grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
          {/* 1. Monthly Contribution */}
          <div className="rounded-2xl bg-slate-900/70 p-4 border border-slate-800 space-y-3">
            <div className="flex justify-between items-center text-xs">
              <span className="font-semibold text-slate-300">Poupança Mensal (Aporte)</span>
              <span className="text-[10px] text-cyan-400 font-mono-numeric">€/mês</span>
            </div>

            {/* Direct Numeric Input */}
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-bold text-slate-400">
                {profile.currency === 'EUR' ? '€' : '$'}
              </span>
              <input
                type="number"
                min="0"
                step="25"
                value={monthlyContribution}
                onChange={(e) => setMonthlyContribution(Math.max(0, parseFloat(e.target.value) || 0))}
                className="w-full rounded-2xl bg-slate-950 border border-cyan-500/30 pl-8 pr-4 py-2 text-base font-mono-numeric font-bold text-white focus:outline-none focus:border-cyan-400 min-h-[44px]"
              />
            </div>

            {/* Slider */}
            <input
              type="range"
              min="0"
              max="3000"
              step="25"
              value={monthlyContribution}
              onChange={(e) => setMonthlyContribution(Number(e.target.value))}
              className="w-full accent-cyan-400 cursor-pointer touch-manipulation"
            />
            <div className="flex justify-between text-[10px] text-slate-500">
              <span>0€</span>
              <span>1.500€</span>
              <span>3.000€</span>
            </div>
          </div>

          {/* 2. Rate */}
          <div className="rounded-2xl bg-slate-900/70 p-4 border border-slate-800 space-y-3">
            <div className="flex justify-between items-center text-xs">
              <span className="font-semibold text-slate-300">Rendimento Anual Estimado</span>
              <span className="text-[10px] text-blue-400 font-mono-numeric">% anual</span>
            </div>

            {/* Direct Numeric Input */}
            <div className="relative">
              <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-sm font-bold text-slate-400">
                %
              </span>
              <input
                type="number"
                min="0"
                max="50"
                step="0.1"
                value={annualRate}
                onChange={(e) => setAnnualRate(Math.max(0, parseFloat(e.target.value) || 0))}
                className="w-full rounded-2xl bg-slate-950 border border-blue-500/30 px-4 py-2 text-base font-mono-numeric font-bold text-white focus:outline-none focus:border-blue-400 min-h-[44px]"
              />
            </div>

            {/* Slider */}
            <input
              type="range"
              min="1"
              max="20"
              step="0.5"
              value={annualRate}
              onChange={(e) => setAnnualRate(Number(e.target.value))}
              className="w-full accent-blue-500 cursor-pointer touch-manipulation"
            />
            <div className="flex justify-between text-[10px] text-slate-500">
              <span>1% (Depósito)</span>
              <span>7.5% (ETF)</span>
              <span>20%</span>
            </div>
          </div>

          {/* 3. Horizon Years */}
          <div className="rounded-2xl bg-slate-900/70 p-4 border border-slate-800 space-y-3">
            <div className="flex justify-between items-center text-xs">
              <span className="font-semibold text-slate-300">Horizonte de Tempo</span>
              <span className="text-[10px] text-indigo-400 font-mono-numeric">Anos</span>
            </div>

            {/* Direct Numeric Input */}
            <div className="relative">
              <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">
                Anos ({horizonYears * 12}m)
              </span>
              <input
                type="number"
                min="1"
                max="50"
                step="1"
                value={horizonYears}
                onChange={(e) => setHorizonYears(Math.max(1, parseInt(e.target.value) || 1))}
                className="w-full rounded-2xl bg-slate-950 border border-indigo-500/30 px-4 py-2 text-base font-mono-numeric font-bold text-white focus:outline-none focus:border-indigo-400 min-h-[44px]"
              />
            </div>

            {/* Slider */}
            <input
              type="range"
              min="1"
              max="40"
              step="1"
              value={horizonYears}
              onChange={(e) => setHorizonYears(Number(e.target.value))}
              className="w-full accent-indigo-500 cursor-pointer touch-manipulation"
            />
            <div className="flex justify-between text-[10px] text-slate-500">
              <span>1 Ano</span>
              <span>20 Anos</span>
              <span>40 Anos</span>
            </div>
          </div>
        </div>

        {/* Projected Milestone KPI highlights */}
        {finalResult && (
          <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="rounded-2xl bg-cyan-950/25 border border-cyan-500/30 p-4">
              <span className="text-[11px] font-semibold text-cyan-400">Património Final Estimado</span>
              <p className="mt-1 text-2xl font-black font-mono-numeric text-white text-glow-cyan">
                {privacyMode ? '••••••••' : formatCurrency(finalResult['Património Total'], profile.currency)}
              </p>
              <span className="text-[10px] text-slate-400">Em {horizonYears} anos</span>
            </div>

            <div className="rounded-2xl bg-blue-950/25 border border-blue-500/30 p-4">
              <span className="text-[11px] font-semibold text-blue-400">Capital Aportado por Ti</span>
              <p className="mt-1 text-xl font-bold font-mono-numeric text-slate-200">
                {privacyMode ? '••••••••' : formatCurrency(finalResult['Capital Aportado'], profile.currency)}
              </p>
              <span className="text-[10px] text-slate-400">Total investido do teu bolso</span>
            </div>

            <div className="rounded-2xl bg-emerald-950/25 border border-emerald-500/30 p-4">
              <span className="text-[11px] font-semibold text-emerald-400">Juros Compostos (+Lucro)</span>
              <p className="mt-1 text-xl font-bold font-mono-numeric text-emerald-300">
                +{privacyMode ? '••••••••' : formatCurrency(finalResult['Juros Compostos / Lucro'], profile.currency)}
              </p>
              <span className="text-[10px] text-emerald-400/80">Ganho passivo gerado</span>
            </div>
          </div>
        )}
      </div>

      {/* Projection Visual Chart (Can be toggled/hidden) */}
      {showChart ? (
        <div className="rounded-3xl glass-panel p-4 sm:p-6 animate-fadeIn">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-cyan-400" />
              <span>Curva de Acumulação ao Longo do Tempo</span>
            </h3>
            <span className="text-xs text-slate-400 font-mono-numeric">60 FPS Otimizado</span>
          </div>

          <div className="h-72 sm:h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={projectionData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="totalGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#00f2fe" stopOpacity={0.6} />
                    <stop offset="100%" stopColor="#00f2fe" stopOpacity={0.05} />
                  </linearGradient>
                  <linearGradient id="capitalGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#3b82f6" stopOpacity={0.4} />
                    <stop offset="100%" stopColor="#3b82f6" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                <XAxis dataKey="label" stroke="#64748b" tick={{ fill: '#94a3b8', fontSize: 11 }} />
                <YAxis stroke="#64748b" tick={{ fill: '#94a3b8', fontSize: 11 }} />
                <Tooltip content={<CustomTooltip currency={profile.currency} privacyMode={privacyMode} />} />
                <Legend verticalAlign="top" height={36} />
                <Area
                  type="monotone"
                  dataKey="Património Total"
                  stroke="#00f2fe"
                  strokeWidth={3}
                  fill="url(#totalGrad)"
                  isAnimationActive={false}
                />
                <Area
                  type="monotone"
                  dataKey="Capital Aportado"
                  stroke="#3b82f6"
                  strokeWidth={2}
                  fill="url(#capitalGrad)"
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      ) : (
        /* Fast Numeric Breakdown Table when Chart is Hidden */
        <div className="rounded-3xl glass-panel p-4 sm:p-6 animate-fadeIn">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Layers className="w-4 h-4 text-cyan-400" />
              <h3 className="text-sm font-bold text-white">Tabela Resumo da Evolução (Modo Rápido)</h3>
            </div>
            <span className="text-xs text-emerald-400 font-semibold">⚡ Interatividade Instantânea</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-300">
              <thead className="bg-slate-900/80 border-b border-slate-800 text-[11px] uppercase tracking-wider text-slate-400">
                <tr>
                  <th className="px-4 py-3 font-bold">Período</th>
                  <th className="px-4 py-3 font-bold">Capital Aportado</th>
                  <th className="px-4 py-3 font-bold">Juros Compostos</th>
                  <th className="px-4 py-3 font-bold text-right">Património Acumulado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 font-mono-numeric">
                {projectionData.map((row, idx) => (
                  <tr key={idx} className="hover:bg-slate-800/30">
                    <td className="px-4 py-2.5 font-bold text-white flex items-center gap-1.5">
                      <Calendar className="w-3 h-3 text-cyan-400" />
                      {row.label}
                    </td>
                    <td className="px-4 py-2.5 text-slate-300">
                      {privacyMode ? '••••' : formatCurrency(row['Capital Aportado'], profile.currency)}
                    </td>
                    <td className="px-4 py-2.5 text-emerald-400 font-semibold">
                      +{privacyMode ? '••••' : formatCurrency(row['Juros Compostos / Lucro'], profile.currency)}
                    </td>
                    <td className="px-4 py-2.5 text-right font-bold text-cyan-300">
                      {privacyMode ? '••••' : formatCurrency(row['Património Total'], profile.currency)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export const WealthSimulator = memo(WealthSimulatorComponent);
