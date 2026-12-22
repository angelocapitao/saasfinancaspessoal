import React, { useState, useMemo, memo } from 'react';
import {
  Search,
  Plus,
  ArrowUpRight,
  ArrowDownRight,
  Trash2,
  Edit2,
  CreditCard,
  FileSpreadsheet,
  CalendarPlus,
  Clock,
  Check,
  ChevronDown,
} from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import { formatCurrency } from '../lib/storage';
import { Transaction, TransactionType } from '../types/finance';
import { TransactionModal } from './modals/TransactionModal';
import { openGoogleCalendarReminder } from '../lib/calendar';

const getTransactionOriginInfo = (tx: Transaction) => {
  const label =
    tx.fundOrigin ||
    (tx.accountSource === 'fisico'
      ? tx.type === 'income'
        ? 'Dinheiro Guardado (Físico)'
        : 'Dinheiro Físico (Guardado)'
      : 'Dinheiro Digital');

  if (label === 'Fonte de Rendimento Mensal') {
    return {
      label,
      badgeClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40',
    };
  }
  if (label === 'Dinheiro Guardado (Físico)' || label === 'Dinheiro Físico (Guardado)') {
    return {
      label,
      badgeClass: 'bg-amber-500/15 text-amber-300 border-amber-500/40',
    };
  }
  return {
    label,
    badgeClass: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/40',
  };
};

export const TransactionsTableComponent: React.FC = () => {
  const { transactions, deleteTransaction, profile, privacyMode } = useFinance();

  const [search, setSearch] = useState('');
  const [selectedType, setSelectedType] = useState<'all' | TransactionType | 'recurring'>('all');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [txToEdit, setTxToEdit] = useState<Transaction | null>(null);
  const [addedCalendarId, setAddedCalendarId] = useState<string | null>(null);
  const [displayLimit, setDisplayLimit] = useState(25);

  // Filtered transactions (optimized)
  const filteredTransactions = useMemo(() => {
    const s = search.trim().toLowerCase();
    return transactions.filter((tx) => {
      const matchSearch =
        !s ||
        tx.description.toLowerCase().includes(s) ||
        (tx.notes && tx.notes.toLowerCase().includes(s)) ||
        (tx.fundOrigin && tx.fundOrigin.toLowerCase().includes(s)) ||
        tx.category.toLowerCase().includes(s);

      let matchType = true;
      if (selectedType === 'income' || selectedType === 'expense') {
        matchType = tx.type === selectedType;
      } else if (selectedType === 'recurring') {
        matchType = Boolean(tx.isRecurring || tx.category === 'Subscrições & Tecnologia');
      }

      const matchCategory = selectedCategory === 'all' || tx.category === selectedCategory;

      return matchSearch && matchType && matchCategory;
    });
  }, [transactions, search, selectedType, selectedCategory]);

  // Sliced transactions to prevent DOM overload on mobile devices
  const visibleTransactions = useMemo(() => {
    return filteredTransactions.slice(0, displayLimit);
  }, [filteredTransactions, displayLimit]);

  // Filtered summary (single loop)
  const summary = useMemo(() => {
    let income = 0;
    let expense = 0;
    for (let i = 0; i < filteredTransactions.length; i++) {
      const tx = filteredTransactions[i];
      if (tx.type === 'income') income += tx.amount;
      else expense += tx.amount;
    }
    return { income, expense, balance: income - expense };
  }, [filteredTransactions]);

  const handleOpenNew = () => {
    setTxToEdit(null);
    setModalOpen(true);
  };

  const handleOpenEdit = (tx: Transaction) => {
    setTxToEdit(tx);
    setModalOpen(true);
  };

  const handleAddToCalendar = (tx: Transaction) => {
    openGoogleCalendarReminder({
      title: tx.description,
      amount: tx.amount,
      currency: profile.currency,
      renewalDate: tx.renewalDate || tx.date,
      frequency: tx.frequency || 'monthly',
      notes: tx.notes,
      category: tx.category,
      paymentMethod: tx.paymentMethod,
    });
    setAddedCalendarId(tx.id);
    setTimeout(() => setAddedCalendarId(null), 2000);
  };

  const exportCSV = () => {
    const headers = ['ID', 'Data', 'Tipo', 'Descricao', 'Montante', 'Origem do Fundo', 'Categoria', 'Metodo', 'Recorrente', 'Renovacao', 'Notas'];
    const rows = filteredTransactions.map((tx) => [
      tx.id,
      tx.date,
      tx.type === 'income' ? 'Receita' : 'Despesa',
      `"${tx.description.replace(/"/g, '""')}"`,
      tx.amount.toFixed(2),
      `"${getTransactionOriginInfo(tx).label}"`,
      `"${tx.category}"`,
      `"${tx.paymentMethod}"`,
      tx.isRecurring ? 'Sim' : 'Nao',
      tx.renewalDate || '',
      `"${(tx.notes || '').replace(/"/g, '""')}"`,
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `sasfinancas-extrato-${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <>
      <div className="space-y-4 sm:space-y-5 transform-gpu">
        {/* Controls Header */}
        <div className="rounded-3xl glass-panel p-4 sm:p-5">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            {/* Search Input */}
            <div className="relative flex-1">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Pesquisar por descrição, categoria..."
                className="w-full rounded-2xl bg-slate-900 border border-slate-700/80 pl-10 pr-4 py-2.5 min-h-[44px] text-xs sm:text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
              />
            </div>

            {/* Filters & Actions */}
            <div className="flex flex-wrap items-center gap-2">
              {/* Type Filter */}
              <div className="flex rounded-2xl bg-slate-900 p-1 border border-slate-800 w-full sm:w-auto overflow-x-auto no-scrollbar">
                <button
                  onClick={() => setSelectedType('all')}
                  className={`flex-1 sm:flex-none rounded-xl px-3 py-2 min-h-[40px] text-xs font-semibold transition active:scale-95 touch-manipulation ${
                    selectedType === 'all'
                      ? 'bg-slate-700 text-white font-bold'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Todas
                </button>
                <button
                  onClick={() => setSelectedType('income')}
                  className={`flex-1 sm:flex-none rounded-xl px-3 py-2 min-h-[40px] text-xs font-semibold transition active:scale-95 touch-manipulation ${
                    selectedType === 'income'
                      ? 'bg-emerald-500/20 text-emerald-300 font-bold'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Receitas
                </button>
                <button
                  onClick={() => setSelectedType('expense')}
                  className={`flex-1 sm:flex-none rounded-xl px-3 py-2 min-h-[40px] text-xs font-semibold transition active:scale-95 touch-manipulation ${
                    selectedType === 'expense'
                      ? 'bg-rose-500/20 text-rose-300 font-bold'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Despesas
                </button>
                <button
                  onClick={() => setSelectedType('recurring')}
                  className={`flex-1 sm:flex-none rounded-xl px-3 py-2 min-h-[40px] text-xs font-semibold transition flex items-center justify-center gap-1 active:scale-95 touch-manipulation ${
                    selectedType === 'recurring'
                      ? 'bg-cyan-500/20 text-cyan-300 font-bold'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <Clock className="w-3.5 h-3.5" />
                  <span>Subscrições</span>
                </button>
              </div>

              <div className="flex items-center gap-2 w-full sm:w-auto">
                {/* CSV Export */}
                <button
                  onClick={exportCSV}
                  className="flex-1 sm:flex-none flex items-center justify-center gap-1.5 rounded-2xl border border-slate-700 bg-slate-900/80 px-4 py-2 min-h-[42px] text-xs font-medium text-slate-300 hover:bg-slate-800 hover:text-white transition active:scale-95 touch-manipulation"
                  title="Exportar CSV"
                >
                  <FileSpreadsheet className="w-4 h-4 text-emerald-400" />
                  <span>Exportar CSV</span>
                </button>

                {/* Add Button */}
                <button
                  onClick={handleOpenNew}
                  className="flex-1 sm:flex-none flex items-center justify-center gap-1.5 rounded-2xl bg-gradient-to-r from-cyan-500 to-blue-600 px-4 py-2 min-h-[42px] text-xs font-bold text-white shadow-lg shadow-cyan-500/20 hover:from-cyan-400 hover:to-blue-500 transition active:scale-95 touch-manipulation"
                >
                  <Plus className="w-4 h-4" />
                  <span>Novo Registo</span>
                </button>
              </div>
            </div>
          </div>

          {/* Quick Summary Pill Bar */}
          <div className="mt-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-t border-slate-800/80 pt-3 text-xs">
            <div className="text-slate-400">
              A apresentar <span className="font-bold text-white">{visibleTransactions.length}</span> de <span className="font-bold text-white">{filteredTransactions.length}</span> registos
            </div>

            <div className="flex flex-wrap items-center gap-2.5 sm:gap-4 font-mono-numeric">
              <span className="text-emerald-400 font-semibold">
                + {privacyMode ? '••••' : formatCurrency(summary.income, profile.currency)}
              </span>
              <span className="text-rose-400 font-semibold">
                - {privacyMode ? '••••' : formatCurrency(summary.expense, profile.currency)}
              </span>
              <span
                className={`font-bold px-2.5 py-1 rounded-xl text-xs ${
                  summary.balance >= 0
                    ? 'bg-emerald-950/40 text-emerald-300 border border-emerald-500/30'
                    : 'bg-rose-950/40 text-rose-300 border border-rose-500/30'
                }`}
              >
                Balanço: {privacyMode ? '••••' : formatCurrency(summary.balance, profile.currency)}
              </span>
            </div>
          </div>
        </div>

        {/* 1. MOBILE CARDS VIEW (< md screens) - NO HORIZONTAL SCROLLING */}
        <div className="md:hidden space-y-3">
          {visibleTransactions.length === 0 ? (
            <div className="rounded-3xl glass-panel p-8 text-center text-slate-400">
              <p className="text-sm font-semibold">Nenhuma transação encontrada.</p>
              <button
                onClick={handleOpenNew}
                className="mt-3 inline-flex items-center gap-1.5 rounded-2xl bg-cyan-500 px-4 py-2.5 min-h-[44px] text-xs font-bold text-slate-950 hover:bg-cyan-400 active:scale-95 touch-manipulation"
              >
                <Plus className="w-4 h-4" /> Registar primeira transação
              </button>
            </div>
          ) : (
            visibleTransactions.map((tx) => {
              const originInfo = getTransactionOriginInfo(tx);
              return (
              <div
                key={tx.id}
                className="rounded-3xl glass-card-interactive p-4 border border-slate-800 space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2.5">
                    <div
                      className={`flex h-9 w-9 items-center justify-center rounded-2xl shrink-0 mt-0.5 ${
                        tx.type === 'income'
                          ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                          : 'bg-rose-500/15 text-rose-400 border border-rose-500/30'
                      }`}
                    >
                      {tx.type === 'income' ? (
                        <ArrowUpRight className="w-4 h-4" />
                      ) : (
                        <ArrowDownRight className="w-4 h-4" />
                      )}
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-white line-clamp-1">{tx.description}</h4>
                      <div className="flex items-center gap-2 mt-0.5 text-[11px] text-slate-400 font-mono-numeric">
                        <span>{tx.date}</span>
                        <span>•</span>
                        <span>{tx.paymentMethod}</span>
                      </div>
                      <div className="flex items-center gap-1.5 flex-wrap mt-1.5">
                        <span
                          className={`rounded-lg border px-2 py-0.5 text-[10px] font-bold ${originInfo.badgeClass}`}
                        >
                          {originInfo.label}
                        </span>
                        {tx.tags &&
                          tx.tags.map((tag) => (
                            <span
                              key={tag}
                              className="rounded bg-slate-800 text-cyan-300 border border-slate-700 px-1.5 py-0.5 text-[9px] font-semibold"
                            >
                              #{tag}
                            </span>
                          ))}
                      </div>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <p
                      className={`text-base font-extrabold font-mono-numeric ${
                        tx.type === 'income' ? 'text-emerald-400' : 'text-rose-400'
                      }`}
                    >
                      {tx.type === 'income' ? '+' : '-'}
                      {privacyMode ? '••••' : formatCurrency(tx.amount, profile.currency)}
                    </p>
                    <span className="inline-block mt-0.5 rounded-lg bg-slate-800 px-2 py-0.5 text-[10px] font-semibold text-slate-300 border border-slate-700">
                      {tx.category}
                    </span>
                  </div>
                </div>

                {tx.notes && (
                  <p className="text-xs text-slate-400 bg-slate-950/40 p-2 rounded-xl border border-slate-800/80">
                    {tx.notes}
                  </p>
                )}

                {/* Mobile Actions: Google Calendar & Edit/Delete */}
                <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-800/80">
                  <button
                    onClick={() => handleAddToCalendar(tx)}
                    className={`flex-1 flex items-center justify-center gap-1.5 rounded-2xl py-2 min-h-[42px] text-xs font-semibold transition active:scale-95 touch-manipulation ${
                      addedCalendarId === tx.id
                        ? 'bg-emerald-500 text-slate-950 font-bold'
                        : 'border border-blue-500/30 bg-blue-950/40 text-blue-200 hover:bg-blue-900/60'
                    }`}
                  >
                    {addedCalendarId === tx.id ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>Aberto!</span>
                      </>
                    ) : (
                      <>
                        <CalendarPlus className="w-3.5 h-3.5 text-cyan-300" />
                        <span>📅 Google Calendar</span>
                      </>
                    )}
                  </button>

                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => handleOpenEdit(tx)}
                      className="rounded-2xl border border-slate-700 bg-slate-800/80 p-2 min-h-[42px] min-w-[42px] flex items-center justify-center text-slate-300 hover:text-white active:scale-95 touch-manipulation"
                      title="Editar"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => {
                        if (confirm(`Pretende eliminar a transação "${tx.description}"?`)) {
                          deleteTransaction(tx.id);
                        }
                      }}
                      className="rounded-2xl border border-rose-500/30 bg-rose-950/30 p-2 min-h-[42px] min-w-[42px] flex items-center justify-center text-rose-300 hover:text-rose-200 active:scale-95 touch-manipulation"
                      title="Eliminar"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
              );
            })
          )}
        </div>

        {/* 2. DESKTOP TABULAR VIEW (>= md screens) */}
        <div className="hidden md:block rounded-3xl glass-panel overflow-hidden">
          {visibleTransactions.length === 0 ? (
            <div className="p-12 text-center text-slate-400">
              <p className="text-sm font-semibold">Nenhuma transação encontrada com os filtros selecionados.</p>
              <button
                onClick={handleOpenNew}
                className="mt-3 inline-flex items-center gap-1.5 rounded-2xl bg-cyan-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-cyan-400"
              >
                <Plus className="w-4 h-4" /> Registar primeira transação
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-300">
                <thead className="bg-slate-900/80 border-b border-slate-800 text-[11px] uppercase tracking-wider text-slate-400">
                  <tr>
                    <th className="px-5 py-3.5 font-bold">Data</th>
                    <th className="px-5 py-3.5 font-bold">Descrição</th>
                    <th className="px-5 py-3.5 font-bold">Origem do Fundo</th>
                    <th className="px-5 py-3.5 font-bold">Categoria</th>
                    <th className="px-5 py-3.5 font-bold">Método</th>
                    <th className="px-5 py-3.5 font-bold text-right">Montante</th>
                    <th className="px-5 py-3.5 font-bold text-center">Google Calendar & Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {visibleTransactions.map((tx) => {
                    const originInfo = getTransactionOriginInfo(tx);
                    return (
                    <tr
                      key={tx.id}
                      className="hover:bg-slate-800/40 transition group font-medium"
                    >
                      {/* Date */}
                      <td className="whitespace-nowrap px-5 py-3.5 font-mono-numeric text-slate-400 text-[11px]">
                        {tx.date}
                      </td>

                      {/* Description & Notes */}
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-2.5">
                          <div
                            className={`flex h-7 w-7 items-center justify-center rounded-xl shrink-0 ${
                              tx.type === 'income'
                                ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                                : 'bg-rose-500/15 text-rose-400 border border-rose-500/30'
                            }`}
                          >
                            {tx.type === 'income' ? (
                              <ArrowUpRight className="w-4 h-4" />
                            ) : (
                              <ArrowDownRight className="w-4 h-4" />
                            )}
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <p className="font-bold text-white text-xs">{tx.description}</p>
                              {tx.isRecurring && (
                                <span className="rounded bg-cyan-500/15 text-cyan-300 px-1.5 py-0.2 text-[9px] font-bold border border-cyan-500/30">
                                  Recorrente
                                </span>
                              )}
                              {tx.tags && tx.tags.length > 0 && (
                                <div className="flex items-center gap-1">
                                  {tx.tags.map((tag) => (
                                    <span key={tag} className="rounded bg-slate-800 text-cyan-300 border border-slate-700 px-1.5 py-0.2 text-[9px] font-semibold">
                                      #{tag}
                                    </span>
                                  ))}
                                </div>
                              )}
                            </div>
                            {tx.notes && (
                              <p className="text-[10px] text-slate-400 truncate max-w-xs">{tx.notes}</p>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* Fund Origin */}
                      <td className="whitespace-nowrap px-5 py-3.5">
                        <span
                          className={`inline-block rounded-lg border px-2.5 py-1 text-[10px] font-bold ${originInfo.badgeClass}`}
                        >
                          {originInfo.label}
                        </span>
                      </td>

                      {/* Category */}
                      <td className="whitespace-nowrap px-5 py-3.5">
                        <span className="rounded-lg bg-slate-800/90 border border-slate-700/60 px-2 py-1 text-[10px] font-semibold text-slate-300">
                          {tx.category}
                        </span>
                      </td>

                      {/* Payment Method */}
                      <td className="whitespace-nowrap px-5 py-3.5 text-slate-400 text-[11px]">
                        <span className="flex items-center gap-1">
                          <CreditCard className="w-3 h-3 text-cyan-400" />
                          {tx.paymentMethod}
                        </span>
                      </td>

                      {/* Amount */}
                      <td className="whitespace-nowrap px-5 py-3.5 text-right font-mono-numeric font-bold text-sm">
                        <span className={tx.type === 'income' ? 'text-emerald-400' : 'text-rose-400'}>
                          {tx.type === 'income' ? '+' : '-'}
                          {privacyMode ? '••••' : formatCurrency(tx.amount, profile.currency)}
                        </span>
                      </td>

                      {/* Actions */}
                      <td className="whitespace-nowrap px-5 py-3.5 text-center">
                        <div className="flex items-center justify-center gap-2">
                          <button
                            onClick={() => handleAddToCalendar(tx)}
                            className={`flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-[11px] font-semibold transition active:scale-95 touch-manipulation ${
                              addedCalendarId === tx.id
                                ? 'bg-emerald-500 text-slate-950 font-bold'
                                : 'border border-blue-500/30 bg-blue-950/40 text-blue-300 hover:bg-blue-900/60 hover:text-white'
                            }`}
                            title="📅 Adicionar ao Google Calendar com lembrete"
                          >
                            {addedCalendarId === tx.id ? (
                              <>
                                <Check className="w-3 h-3" />
                                <span>Aberto!</span>
                              </>
                            ) : (
                              <>
                                <CalendarPlus className="w-3 h-3 text-cyan-300" />
                                <span>📅 Calendar</span>
                              </>
                            )}
                          </button>

                          <div className="flex items-center gap-1 opacity-70 group-hover:opacity-100 transition">
                            <button
                              onClick={() => handleOpenEdit(tx)}
                              className="rounded-xl p-2 text-slate-400 hover:bg-slate-700 hover:text-white touch-manipulation"
                              title="Editar"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => {
                                if (confirm(`Pretende eliminar a transação "${tx.description}"?`)) {
                                  deleteTransaction(tx.id);
                                }
                              }}
                              className="rounded-xl p-2 text-slate-400 hover:bg-rose-950/40 hover:text-rose-400 touch-manipulation"
                              title="Eliminar"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </td>
                    </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Load More Button if list is long */}
        {filteredTransactions.length > displayLimit && (
          <div className="text-center pt-2">
            <button
              onClick={() => setDisplayLimit((prev) => prev + 25)}
              className="inline-flex items-center gap-2 rounded-2xl border border-cyan-500/30 bg-cyan-950/30 px-6 py-2.5 min-h-[44px] text-xs font-bold text-cyan-300 hover:bg-cyan-900/40 transition active:scale-95 touch-manipulation"
            >
              <ChevronDown className="w-4 h-4" />
              <span>Carregar Mais Registos ({filteredTransactions.length - displayLimit} restantes)</span>
            </button>
          </div>
        )}
      </div>

      <TransactionModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        transactionToEdit={txToEdit}
      />
    </>
  );
};

export const TransactionsTable = memo(TransactionsTableComponent);
