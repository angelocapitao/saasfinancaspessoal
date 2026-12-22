import React, { useState, memo } from 'react';
import {
  Plus,
  ArrowDownRight,
  ArrowUpRight,
  Zap,
  Check,
  Tag,
  Wallet,
  Building,
  Smartphone,
  Coins,
} from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import {
  TransactionCategory,
  TransactionType,
  PaymentMethod,
  IncomeOrigin,
  ExpenseOrigin,
  DEFAULT_INCOME_ORIGINS,
  DEFAULT_EXPENSE_ORIGINS,
} from '../types/finance';

const PRESET_ACCOUNTS = [
  { id: 'revolut', label: 'Revolut', icon: Building, source: 'digital' as const, method: 'Cartão MB / Débito' as PaymentMethod },
  { id: 'mbway', label: 'MB WAY', icon: Smartphone, source: 'digital' as const, method: 'MB WAY' as PaymentMethod },
  { id: 'ca', label: 'Crédito Agrícola', icon: Wallet, source: 'digital' as const, method: 'Transferência Bancária' as PaymentMethod },
  { id: 'numerario', label: 'Numerário', icon: Coins, source: 'fisico' as const, method: 'Dinheiro' as PaymentMethod },
];

export const QuickAddBarComponent: React.FC = () => {
  const { addTransaction, profile } = useFinance();

  // Manual direct registration form state
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [type, setType] = useState<TransactionType>('expense');
  const [category, setCategory] = useState<TransactionCategory>('Despesas recorrentes');
  const [incomeOrigin, setIncomeOrigin] = useState<IncomeOrigin>('Fonte de Rendimento Mensal');
  const [expenseOrigin, setExpenseOrigin] = useState<ExpenseOrigin>('Dinheiro Digital');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Cartão MB / Débito');
  const [accountSource, setAccountSource] = useState<'digital' | 'fisico'>('digital');
  const [activeAccountTag, setActiveAccountTag] = useState<string>('revolut');
  const [justAdded, setJustAdded] = useState(false);

  const handleSelectAccountTag = (preset: typeof PRESET_ACCOUNTS[0]) => {
    setActiveAccountTag(preset.id);
    setAccountSource(preset.source);
    setPaymentMethod(preset.method);

    if (preset.source === 'fisico') {
      if (type === 'income') {
        setIncomeOrigin('Dinheiro Guardado (Físico)');
      } else {
        setExpenseOrigin('Dinheiro Físico (Guardado)');
      }
    } else {
      if (type === 'income') {
        if (incomeOrigin === 'Dinheiro Guardado (Físico)') {
          setIncomeOrigin('Dinheiro Digital');
        }
      } else {
        setExpenseOrigin('Dinheiro Digital');
      }
    }
  };

  const handleSelectIncomeOrigin = (origin: IncomeOrigin) => {
    setIncomeOrigin(origin);
    if (origin === 'Dinheiro Guardado (Físico)') {
      setAccountSource('fisico');
      setActiveAccountTag('numerario');
      setPaymentMethod('Dinheiro');
    } else {
      setAccountSource('digital');
      if (activeAccountTag === 'numerario') {
        setActiveAccountTag('revolut');
      }
      setPaymentMethod('Transferência Bancária');
    }
    if (
      !category ||
      DEFAULT_INCOME_ORIGINS.includes(category as IncomeOrigin) ||
      category === 'Despesas recorrentes' ||
      category === 'Alimentação'
    ) {
      setCategory(origin);
    }
  };

  const handleSelectExpenseOrigin = (origin: ExpenseOrigin) => {
    setExpenseOrigin(origin);
    if (origin === 'Dinheiro Físico (Guardado)') {
      setAccountSource('fisico');
      setActiveAccountTag('numerario');
      setPaymentMethod('Dinheiro');
    } else {
      setAccountSource('digital');
      if (activeAccountTag === 'numerario') {
        setActiveAccountTag('revolut');
        setPaymentMethod('Cartão MB / Débito');
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const num = parseFloat(amount);
    if (!description || isNaN(num) || num <= 0) return;

    const selectedOrigin = type === 'income' ? incomeOrigin : expenseOrigin;
    const isPhysical =
      selectedOrigin === 'Dinheiro Guardado (Físico)' ||
      selectedOrigin === 'Dinheiro Físico (Guardado)';

    await addTransaction({
      description: description.trim(),
      amount: num,
      type,
      category:
        category.trim() ||
        (type === 'income' ? incomeOrigin : 'Despesas recorrentes'),
      paymentMethod: isPhysical ? 'Dinheiro' : paymentMethod,
      accountSource: isPhysical ? 'fisico' : 'digital',
      fundOrigin: selectedOrigin,
      tags: [activeAccountTag],
      date: new Date().toISOString().split('T')[0],
      notes: `Registo direto via [${selectedOrigin}] (${PRESET_ACCOUNTS.find((a) => a.id === activeAccountTag)?.label || activeAccountTag})`,
    });

    setDescription('');
    setAmount('');
    setJustAdded(true);
    setTimeout(() => setJustAdded(false), 2000);
  };

  return (
    <div className="rounded-3xl glass-panel p-4 border-cyan-500/20 transform-gpu">
      <form onSubmit={handleSubmit} className="flex flex-col gap-3.5">
        {/* Preset Account Tags */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Conta de Destino / Origem:
            </span>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {PRESET_ACCOUNTS.map((acc) => {
              const Icon = acc.icon;
              const isSelected = activeAccountTag === acc.id;
              const isFisico = acc.source === 'fisico';

              return (
                <button
                  key={acc.id}
                  type="button"
                  onClick={() => handleSelectAccountTag(acc)}
                  className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 min-h-[38px] text-xs font-bold transition active:scale-95 touch-manipulation border ${
                    isSelected
                      ? isFisico
                        ? 'bg-amber-500/20 text-amber-300 border-amber-500/50 shadow-md shadow-amber-500/15'
                        : 'bg-cyan-500/20 text-cyan-300 border-cyan-500/50 shadow-md shadow-cyan-500/15'
                      : 'bg-slate-900/80 text-slate-400 border-slate-800 hover:text-white hover:border-slate-700'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>[{acc.label}]</span>
                  {isFisico && (
                    <span className="text-[9px] rounded bg-amber-400/20 px-1 text-amber-300 font-normal">
                      Físico
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Type Toggle */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-2 border-t border-slate-800/80">
          <div className="flex items-center gap-2 text-xs font-bold text-cyan-400 shrink-0">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-cyan-500/10 border border-cyan-500/30 text-cyan-400">
              <Zap className="w-3.5 h-3.5" />
            </div>
            <span>Registo Direto</span>
          </div>

          <div className="flex rounded-xl bg-slate-900 p-1 border border-slate-800">
            <button
              type="button"
              onClick={() => {
                setType('expense');
                if (
                  DEFAULT_INCOME_ORIGINS.includes(category as IncomeOrigin) ||
                  category === 'Fonte de rendimento mensal' ||
                  category === 'Dinheiro guardado'
                ) {
                  setCategory('Despesas recorrentes');
                }
                setExpenseOrigin(accountSource === 'fisico' ? 'Dinheiro Físico (Guardado)' : 'Dinheiro Digital');
              }}
              className={`flex items-center gap-1 rounded-lg px-3 py-1.5 min-h-[36px] text-xs font-semibold transition active:scale-95 touch-manipulation ${
                type === 'expense'
                  ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30 font-bold'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <ArrowDownRight className="w-3.5 h-3.5 text-rose-400" />
              Despesa
            </button>
            <button
              type="button"
              onClick={() => {
                setType('income');
                const targetOrigin: IncomeOrigin =
                  accountSource === 'fisico'
                    ? 'Dinheiro Guardado (Físico)'
                    : 'Fonte de Rendimento Mensal';
                setIncomeOrigin(targetOrigin);
                setCategory(targetOrigin);
                setPaymentMethod(accountSource === 'fisico' ? 'Dinheiro' : 'Transferência Bancária');
              }}
              className={`flex items-center gap-1 rounded-lg px-3 py-1.5 min-h-[36px] text-xs font-semibold transition active:scale-95 touch-manipulation ${
                type === 'income'
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-bold'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <ArrowUpRight className="w-3.5 h-3.5 text-emerald-400" />
              Receita / Entrada
            </button>
          </div>
        </div>

        {/* ORIGEM DO FUNDO SELECTOR (3 para Receita, 2 para Despesa) */}
        {type === 'income' ? (
          <div className="flex items-center gap-2 flex-wrap text-xs animate-fadeIn">
            <span className="text-[11px] text-emerald-300 font-bold">Origem dos Fundos:</span>
            {DEFAULT_INCOME_ORIGINS.map((origin) => {
              const isSelected = incomeOrigin === origin;
              const isFisico = origin === 'Dinheiro Guardado (Físico)';
              return (
                <button
                  key={origin}
                  type="button"
                  onClick={() => handleSelectIncomeOrigin(origin)}
                  className={`rounded-xl px-3 py-1.5 min-h-[36px] text-[11px] font-semibold transition active:scale-95 touch-manipulation border ${
                    isSelected
                      ? isFisico
                        ? 'bg-amber-500/20 text-amber-300 border-amber-500/50 shadow-sm'
                        : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50 shadow-sm'
                      : 'bg-slate-900/80 text-slate-400 border-slate-800 hover:text-white hover:border-slate-700'
                  }`}
                >
                  {origin}
                </button>
              );
            })}
          </div>
        ) : (
          <div className="flex items-center gap-2 flex-wrap text-xs animate-fadeIn">
            <span className="text-[11px] text-rose-300 font-bold">Origem do Fundo:</span>
            {DEFAULT_EXPENSE_ORIGINS.map((origin) => {
              const isSelected = expenseOrigin === origin;
              const isFisico = origin === 'Dinheiro Físico (Guardado)';
              return (
                <button
                  key={origin}
                  type="button"
                  onClick={() => handleSelectExpenseOrigin(origin)}
                  className={`rounded-xl px-3 py-1.5 min-h-[36px] text-[11px] font-semibold transition active:scale-95 touch-manipulation border ${
                    isSelected
                      ? isFisico
                        ? 'bg-amber-500/20 text-amber-300 border-amber-500/50 shadow-sm'
                        : 'bg-cyan-500/20 text-cyan-300 border-cyan-500/50 shadow-sm'
                      : 'bg-slate-900/80 text-slate-400 border-slate-800 hover:text-white hover:border-slate-700'
                  }`}
                >
                  {origin}
                </button>
              );
            })}
          </div>
        )}

        {/* Inputs row */}
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
          {/* Description */}
          <div className="sm:col-span-5">
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={
                type === 'income'
                  ? 'Descrição (ex: Trabalho Flyer, Salário...)'
                  : 'Descrição (ex: Supermercado, Almoço...)'
              }
              className="w-full rounded-2xl bg-slate-900 border border-slate-700/80 px-3.5 py-2.5 min-h-[44px] text-xs sm:text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
              required
            />
          </div>

          {/* Amount */}
          <div className="sm:col-span-3 relative">
            <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-bold text-slate-400">
              {profile.currency === 'EUR' ? '€' : '$'}
            </span>
            <input
              type="number"
              step="0.01"
              min="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0.00"
              className="w-full rounded-2xl bg-slate-900 border border-slate-700/80 pl-8 pr-3 py-2.5 min-h-[44px] text-xs sm:text-sm font-mono-numeric font-bold text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
              required
            />
          </div>

          {/* Category */}
          <div className="sm:col-span-4 relative">
            <Tag className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-500 pointer-events-none" />
            <input
              type="text"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              placeholder={type === 'income' ? 'Categoria / Origem' : 'Ex: Despesas recorrentes'}
              className="w-full rounded-2xl bg-slate-900 border border-slate-700/80 pl-8 pr-3 py-2.5 min-h-[44px] text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
              required
            />
          </div>
        </div>

        {/* Submit */}
        <div className="flex justify-end">
          <button
            type="submit"
            className={`w-full sm:w-auto flex items-center justify-center gap-2 rounded-2xl px-6 py-2.5 min-h-[44px] text-xs font-bold text-white transition active:scale-95 touch-manipulation ${
              justAdded
                ? 'bg-emerald-600 text-white'
                : 'bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 shadow-md shadow-cyan-500/20'
            }`}
          >
            {justAdded ? (
              <>
                <Check className="w-4 h-4" />
                <span>Registo Guardado com Sucesso!</span>
              </>
            ) : (
              <>
                <Plus className="w-4 h-4" />
                <span>
                  Adicionar ({type === 'income' ? incomeOrigin : expenseOrigin})
                </span>
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
};

export const QuickAddBar = memo(QuickAddBarComponent);
