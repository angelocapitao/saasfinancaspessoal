import React, { useState, useMemo, memo } from 'react';
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import {
  TrendingUp,
  PieChart as PieIcon,
  BarChart3,
  Layers,
} from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import { formatCurrency } from '../lib/storage';

const CATEGORY_COLORS: Record<string, string> = {
  'Habitação & Renda': '#3b82f6', // blue
  'Alimentação & Supermercado': '#06b6d4', // cyan
  'Transportes & Combustível': '#8b5cf6', // purple
  'Lazer & Restaurantes': '#f59e0b', // amber
  'Contas & Eletricidade': '#ec4899', // pink
  'Subscrições & Tecnologia': '#6366f1', // indigo
  'Saúde & Farmácia': '#10b981', // emerald
  'Poupança & Investimentos': '#14b8a6', // teal
  'Educação & Cursos': '#a855f7', // violet
  'Compras & Vestuário': '#f43f5e', // rose
  'Outros': '#64748b', // slate
};

// Custom Chart Tooltip memoized
const CustomTooltip = memo(({ active, payload, label, currency, privacyMode }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="rounded-2xl border border-cyan-500/30 bg-[#0c1427]/95 p-3 shadow-2xl backdrop-blur-md transform-gpu pointer-events-none">
        <p className="text-xs font-bold text-white border-b border-slate-800 pb-1 mb-1.5">{label}</p>
        <div className="space-y-1 text-xs">
          {payload.map((entry: any, index: number) => (
            <div key={`item-${index}`} className="flex items-center justify-between gap-3 font-mono-numeric">
              <span className="flex items-center gap-1.5" style={{ color: entry.color || entry.stroke }}>
                <span className="h-2 w-2 rounded-full shrink-0" style={{ backgroundColor: entry.color || entry.stroke }} />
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
CustomTooltip.displayName = 'CustomTooltip';

export const InteractiveChartsComponent: React.FC = () => {
  const { transactions, profile, metaReal, privacyMode } = useFinance();
  const [chartView, setChartView] = useState<'cashflow' | 'wealth' | 'categories'>('cashflow');

  // 1. Calculate Monthly Cashflow (Entradas vs Saídas)
  const cashflowData = useMemo(() => {
    const monthlyMap: Record<string, { month: string; Entradas: number; Despesas: number; Saldo: number }> = {};

    const monthNames = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
    const now = new Date();

    for (let i = 4; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const label = `${monthNames[d.getMonth()]}`;
      monthlyMap[key] = { month: label, Entradas: 0, Despesas: 0, Saldo: 0 };
    }

    for (let i = 0; i < transactions.length; i++) {
      const tx = transactions[i];
      const monthKey = tx.date.substring(0, 7);
      if (monthlyMap[monthKey]) {
        if (tx.type === 'income') {
          monthlyMap[monthKey].Entradas += tx.amount;
        } else {
          monthlyMap[monthKey].Despesas += tx.amount;
        }
      }
    }

    return Object.values(monthlyMap).map((val) => ({
      ...val,
      Saldo: val.Entradas - val.Despesas,
    }));
  }, [transactions]);

  // 2. Calculate Capital / Net Worth Progression (Evolução do Capital & Salvaguarda)
  const wealthData = useMemo(() => {
    const points = [];
    const now = new Date();
    const currentTotal = metaReal;
    const currentSal = profile.salvaguarda;
    const currentPos = profile.saldoPos;

    const monthNames = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];

    for (let i = 3; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const factor = 1 - i * 0.045;
      points.push({
        month: monthNames[d.getMonth()],
        'Património': Math.round(currentTotal * factor),
        Salvaguarda: Math.round(currentSal * (1 - i * 0.03)),
        'Saldo POS': Math.round(currentPos * factor),
      });
    }

    const monthlyDelta = profile.monthlySavingsTarget || 0;
    for (let i = 1; i <= 2; i++) {
      const d = new Date(now.getFullYear(), now.getMonth() + i, 1);
      points.push({
        month: `${monthNames[d.getMonth()]} (P)`,
        'Património': Math.round(currentTotal + monthlyDelta * i),
        Salvaguarda: Math.round(currentSal + monthlyDelta * 0.6 * i),
        'Saldo POS': Math.round(currentPos + monthlyDelta * 0.4 * i),
      });
    }

    return points;
  }, [metaReal, profile.salvaguarda, profile.saldoPos, profile.monthlySavingsTarget]);

  // 3. Calculate Category Breakdown (Despesas por Categoria)
  const categoryData = useMemo(() => {
    const map: Record<string, number> = {};
    let totalExpenses = 0;

    for (let i = 0; i < transactions.length; i++) {
      const tx = transactions[i];
      if (tx.type === 'expense') {
        map[tx.category] = (map[tx.category] || 0) + tx.amount;
        totalExpenses += tx.amount;
      }
    }

    if (totalExpenses === 0) {
      return [{ name: 'Sem Despesas', value: 1, percentage: 100, color: '#475569' }];
    }

    return Object.entries(map)
      .map(([cat, val]) => ({
        name: cat,
        value: Math.round(val * 100) / 100,
        percentage: Math.round((val / totalExpenses) * 100),
        color: CATEGORY_COLORS[cat] || '#38bdf8',
      }))
      .sort((a, b) => b.value - a.value);
  }, [transactions]);

  return (
    <div className="rounded-3xl glass-panel p-4 sm:p-6 overflow-hidden transform-gpu">
      {/* Header with Switchers */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-slate-800/80 pb-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-2xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 shrink-0">
            <TrendingUp className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>
          <div>
            <h2 className="text-sm sm:text-base font-bold text-white">Análise e Fluxo Financeiro</h2>
            <p className="text-[11px] text-slate-400">Gráficos dinâmicos em tempo real</p>
          </div>
        </div>

        {/* View Toggle Tabs (Touch Friendly with active touch-manipulation) */}
        <div className="flex items-center gap-1 rounded-2xl bg-slate-900 p-1 border border-slate-800 overflow-x-auto no-scrollbar touch-manipulation">
          <button
            onClick={() => setChartView('cashflow')}
            className={`flex items-center justify-center gap-1.5 rounded-xl px-2.5 sm:px-3 py-1.5 min-h-[38px] text-xs font-semibold whitespace-nowrap transition-transform active:scale-95 touch-manipulation ${
              chartView === 'cashflow'
                ? 'bg-cyan-500 text-slate-950 font-bold shadow-md shadow-cyan-500/20'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5 shrink-0" />
            <span>Fluxo</span>
          </button>
          <button
            onClick={() => setChartView('wealth')}
            className={`flex items-center justify-center gap-1.5 rounded-xl px-2.5 sm:px-3 py-1.5 min-h-[38px] text-xs font-semibold whitespace-nowrap transition-transform active:scale-95 touch-manipulation ${
              chartView === 'wealth'
                ? 'bg-blue-600 text-white font-bold shadow-md shadow-blue-600/20'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Layers className="w-3.5 h-3.5 shrink-0" />
            <span>Evolução</span>
          </button>
          <button
            onClick={() => setChartView('categories')}
            className={`flex items-center justify-center gap-1.5 rounded-xl px-2.5 sm:px-3 py-1.5 min-h-[38px] text-xs font-semibold whitespace-nowrap transition-transform active:scale-95 touch-manipulation ${
              chartView === 'categories'
                ? 'bg-indigo-600 text-white font-bold shadow-md shadow-indigo-600/20'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <PieIcon className="w-3.5 h-3.5 shrink-0" />
            <span>Categorias</span>
          </button>
        </div>
      </div>

      {/* Main Chart Area with isAnimationActive=false for zero lag on mobile */}
      <div className="mt-4 sm:mt-6">
        {chartView === 'cashflow' && (
          <div>
            <div className="h-60 sm:h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={cashflowData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                  <defs>
                    <linearGradient id="incomeGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#10b981" stopOpacity={0.9} />
                      <stop offset="100%" stopColor="#059669" stopOpacity={0.4} />
                    </linearGradient>
                    <linearGradient id="expenseGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#f43f5e" stopOpacity={0.9} />
                      <stop offset="100%" stopColor="#e11d48" stopOpacity={0.4} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                  <XAxis dataKey="month" stroke="#64748b" tick={{ fill: '#94a3b8', fontSize: 10 }} />
                  <YAxis stroke="#64748b" tick={{ fill: '#94a3b8', fontSize: 10 }} />
                  <Tooltip content={<CustomTooltip currency={profile.currency} privacyMode={privacyMode} />} />
                  <Legend
                    verticalAlign="top"
                    height={30}
                    formatter={(value) => <span className="text-xs font-medium text-slate-300">{value}</span>}
                  />
                  <Bar
                    dataKey="Entradas"
                    fill="url(#incomeGrad)"
                    radius={[6, 6, 0, 0]}
                    maxBarSize={28}
                    isAnimationActive={false}
                  />
                  <Bar
                    dataKey="Despesas"
                    fill="url(#expenseGrad)"
                    radius={[6, 6, 0, 0]}
                    maxBarSize={28}
                    isAnimationActive={false}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {chartView === 'wealth' && (
          <div>
            <div className="h-60 sm:h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={wealthData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                  <defs>
                    <linearGradient id="wealthGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#00f2fe" stopOpacity={0.4} />
                      <stop offset="100%" stopColor="#00f2fe" stopOpacity={0.0} />
                    </linearGradient>
                    <linearGradient id="salvaguardaGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#3b82f6" stopOpacity={0.4} />
                      <stop offset="100%" stopColor="#3b82f6" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                  <XAxis dataKey="month" stroke="#64748b" tick={{ fill: '#94a3b8', fontSize: 10 }} />
                  <YAxis stroke="#64748b" tick={{ fill: '#94a3b8', fontSize: 10 }} />
                  <Tooltip content={<CustomTooltip currency={profile.currency} privacyMode={privacyMode} />} />
                  <Legend
                    verticalAlign="top"
                    height={30}
                    formatter={(value) => <span className="text-xs font-medium text-slate-300">{value}</span>}
                  />
                  <Area
                    type="monotone"
                    dataKey="Património"
                    stroke="#00f2fe"
                    strokeWidth={2.5}
                    fill="url(#wealthGrad)"
                    isAnimationActive={false}
                  />
                  <Area
                    type="monotone"
                    dataKey="Salvaguarda"
                    stroke="#3b82f6"
                    strokeWidth={2}
                    fill="url(#salvaguardaGrad)"
                    isAnimationActive={false}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {chartView === 'categories' && (
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 sm:gap-6 items-center">
            <div className="h-56 sm:h-64 md:col-span-6 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categoryData}
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={80}
                    paddingAngle={3}
                    dataKey="value"
                    isAnimationActive={false}
                  >
                    {categoryData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} stroke="#0c1427" strokeWidth={2} />
                    ))}
                  </Pie>
                  <Tooltip content={<CustomTooltip currency={profile.currency} privacyMode={privacyMode} />} />
                </PieChart>
              </ResponsiveContainer>
            </div>

            {/* Category Legend List */}
            <div className="md:col-span-6 space-y-2 max-h-56 sm:max-h-64 overflow-y-auto pr-1">
              {categoryData.map((item) => (
                <div
                  key={item.name}
                  className="flex items-center justify-between rounded-2xl bg-slate-900/60 p-2.5 border border-slate-800/80"
                >
                  <div className="flex items-center gap-2">
                    <span className="h-3 w-3 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
                    <span className="text-xs font-medium text-slate-200">{item.name}</span>
                  </div>
                  <div className="flex items-center gap-2 font-mono-numeric text-xs font-semibold">
                    <span className="text-slate-400">({item.percentage}%)</span>
                    <span className="text-white">
                      {privacyMode ? '••••' : formatCurrency(item.value, profile.currency)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export const InteractiveCharts = memo(InteractiveChartsComponent);
