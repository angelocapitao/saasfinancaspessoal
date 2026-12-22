import React, { useState, useMemo, memo } from 'react';
import {
  Calendar,
  Bell,
  Clock,
  Plus,
  CalendarPlus,
  Edit2,
  Trash2,
  Globe,
  AlertTriangle,
  Server,
} from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import { formatCurrency } from '../lib/storage';
import { Transaction } from '../types/finance';
import { openGoogleCalendarReminder } from '../lib/calendar';
import { TransactionModal } from './modals/TransactionModal';

export const SubscriptionsManagerComponent: React.FC = () => {
  const { transactions, deleteTransaction, profile, privacyMode } = useFinance();
  const [modalOpen, setModalOpen] = useState(false);
  const [txToEdit, setTxToEdit] = useState<Transaction | null>(null);

  // Filter all recurring transactions, subscriptions, or domains
  const subscriptions = useMemo(() => {
    return transactions.filter(
      (tx) =>
        tx.isRecurring ||
        tx.category === 'Subscrições & Tecnologia' ||
        tx.category === 'Domínios & Servidores' ||
        tx.renewalDate
    );
  }, [transactions]);

  // Calculate days remaining until renewal
  const calculateDaysRemaining = (renewalDateStr?: string) => {
    if (!renewalDateStr) return null;
    const now = new Date();
    now.setHours(0, 0, 0, 0);
    const renewal = new Date(renewalDateStr);
    renewal.setHours(0, 0, 0, 0);
    const diffTime = renewal.getTime() - now.getTime();
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  };

  // Subscriptions categorization by strict 3-state radar:
  // 🔴 Vermelho: Vence hoje ou atrasado (<= 0 dias)
  // 🟡 Amarelo: Faltam 7 dias ou menos (1 a 7 dias)
  // 🔘 Cinzento: Faltam mais de 7 dias (> 7 dias)
  const categorizedSubs = useMemo(() => {
    return subscriptions.map((sub) => {
      const daysLeft = calculateDaysRemaining(sub.renewalDate);
      let radarState: 'red' | 'yellow' | 'grey' = 'grey';
      if (daysLeft !== null) {
        if (daysLeft <= 0) {
          radarState = 'red';
        } else if (daysLeft <= 7) {
          radarState = 'yellow';
        } else {
          radarState = 'grey';
        }
      }
      return {
        ...sub,
        daysLeft,
        radarState,
      };
    }).sort((a, b) => {
      // Sort red first, then yellow, then grey
      const order = { red: 0, yellow: 1, grey: 2 };
      if (order[a.radarState] !== order[b.radarState]) {
        return order[a.radarState] - order[b.radarState];
      }
      return (a.daysLeft ?? 999) - (b.daysLeft ?? 999);
    });
  }, [subscriptions]);

  const urgentCount = useMemo(() => {
    return categorizedSubs.filter((s) => s.radarState === 'red' || s.radarState === 'yellow').length;
  }, [categorizedSubs]);

  // Monthly & Yearly Total Cost
  const costs = useMemo(() => {
    let monthlyTotal = 0;
    for (let i = 0; i < subscriptions.length; i++) {
      const sub = subscriptions[i];
      if (sub.type === 'expense') {
        if (sub.frequency === 'yearly') {
          monthlyTotal += sub.amount / 12;
        } else if (sub.frequency === 'quarterly') {
          monthlyTotal += sub.amount / 3;
        } else if (sub.frequency === 'weekly') {
          monthlyTotal += sub.amount * 4.33;
        } else {
          monthlyTotal += sub.amount;
        }
      }
    }

    return {
      monthly: monthlyTotal,
      yearly: monthlyTotal * 12,
      count: subscriptions.length,
    };
  }, [subscriptions]);

  const handleAddToCalendar = (sub: Transaction) => {
    openGoogleCalendarReminder({
      title: sub.description,
      amount: sub.amount,
      currency: profile.currency,
      renewalDate: sub.renewalDate || sub.date,
      frequency: sub.frequency || 'monthly',
      notes: sub.notes,
      category: sub.category,
      paymentMethod: sub.paymentMethod,
    });
  };

  return (
    <>
      <div className="space-y-4 sm:space-y-6 transform-gpu">
        {/* RADAR BANNER (SE EXISTIREM ALERTAS AMARELOS OU VERMELHOS) */}
        {urgentCount > 0 && (
          <div className="relative overflow-hidden rounded-3xl border border-rose-500/40 bg-gradient-to-r from-rose-950/40 via-amber-950/30 to-slate-900/80 p-4 sm:p-5 shadow-2xl backdrop-blur-md">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-3 sm:gap-4">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-rose-500/20 border border-rose-500/40 text-rose-400 shrink-0">
                  <Bell className="w-5 h-5 animate-bounce" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="rounded-md bg-rose-500/20 px-2 py-0.5 text-[10px] font-bold text-rose-300 border border-rose-500/30">
                      RADAR ATIVO
                    </span>
                    <h3 className="text-xs sm:text-sm font-bold text-white">
                      {urgentCount} {urgentCount === 1 ? 'subscrição/domínio requer' : 'subscrições/domínios requerem'} atenção imediata!
                    </h3>
                  </div>
                  <p className="mt-1 text-xs text-slate-300">
                    Aviso: certifique-se de que dispõe de saldo na respetiva conta antes da renovação automática.
                  </p>
                </div>
              </div>

              {/* Quick actions for urgent renewals */}
              <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
                {categorizedSubs
                  .filter((item) => item.radarState === 'red' || item.radarState === 'yellow')
                  .slice(0, 3)
                  .map((item) => (
                    <button
                      key={item.id}
                      onClick={() => handleAddToCalendar(item)}
                      className={`flex-1 sm:flex-none flex items-center justify-center gap-1.5 rounded-2xl border px-3.5 py-2 min-h-[40px] text-xs font-bold transition shadow-sm active:scale-95 touch-manipulation ${
                        item.radarState === 'red'
                          ? 'bg-rose-500/20 border-rose-500/40 text-rose-200 hover:bg-rose-500/30'
                          : 'bg-amber-500/20 border-amber-500/40 text-amber-200 hover:bg-amber-500/30'
                      }`}
                    >
                      <CalendarPlus className="w-4 h-4" />
                      <span>
                        {item.description.split(' ')[0]} ({item.daysLeft !== null && item.daysLeft <= 0 ? 'Vence Hoje!' : `${item.daysLeft}d`})
                      </span>
                    </button>
                  ))}
              </div>
            </div>
          </div>
        )}

        {/* 3-STATE RADAR LEGEND BAR */}
        <div className="rounded-2xl bg-slate-900/90 border border-slate-800 p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-cyan-400" />
            <span className="font-bold text-white">Radar de Prazos & Domínios:</span>
          </div>

          <div className="flex items-center gap-3 sm:gap-4 flex-wrap">
            <div className="flex items-center gap-1.5">
              <span className="flex h-3 w-3 rounded-full bg-slate-500 ring-2 ring-slate-700" />
              <span className="text-slate-400 font-medium">🔘 Mais de 7 dias (&gt; 7d)</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="flex h-3 w-3 rounded-full bg-amber-400 ring-2 ring-amber-500/30 animate-pulse" />
              <span className="text-amber-300 font-medium">🟡 Até 7 dias (&le; 7d)</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="flex h-3 w-3 rounded-full bg-rose-500 ring-2 ring-rose-500/30 animate-ping" />
              <span className="text-rose-400 font-bold">🔴 Vence Hoje / Vencido</span>
            </div>
          </div>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 sm:gap-4">
          <div className="rounded-3xl glass-panel p-4 sm:p-5 border-cyan-500/20">
            <span className="text-xs font-medium text-slate-400">Total Mensal em Subscrições</span>
            <p className="mt-2 text-2xl font-black font-mono-numeric text-white text-glow-cyan">
              {privacyMode ? '••••' : formatCurrency(costs.monthly, profile.currency)}
            </p>
            <span className="text-[11px] text-cyan-400 font-semibold mt-1 inline-block">
              {costs.count} serviços recorrentes
            </span>
          </div>

          <div className="rounded-3xl glass-panel p-4 sm:p-5 border-blue-500/20">
            <span className="text-xs font-medium text-slate-400">Impacto Anual Estimado</span>
            <p className="mt-2 text-2xl font-black font-mono-numeric text-blue-200">
              {privacyMode ? '••••' : formatCurrency(costs.yearly, profile.currency)}
            </p>
            <span className="text-[11px] text-slate-400 mt-1 inline-block">
              Custo anual acumulado
            </span>
          </div>

          <div className="sm:col-span-2 md:col-span-1 rounded-3xl glass-panel p-4 sm:p-5 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-400">Adicionar Subscrição / Domínio</span>
              <Globe className="w-4 h-4 text-cyan-400" />
            </div>
            <button
              onClick={() => {
                setTxToEdit(null);
                setModalOpen(true);
              }}
              className="mt-3 flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-cyan-500 to-blue-600 py-3 min-h-[44px] text-xs font-bold text-white shadow-md shadow-cyan-500/20 hover:from-cyan-400 hover:to-blue-500 transition active:scale-95 touch-manipulation"
            >
              <Plus className="w-4 h-4" />
              <span>Nova Subscrição / Domínio</span>
            </button>
          </div>
        </div>

        {/* Subscriptions Grid */}
        <div className="rounded-3xl glass-panel p-4 sm:p-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-800 pb-4 mb-4">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-400">
                <Clock className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-sm sm:text-base font-bold text-white">Despesas & Assinaturas Recorrentes</h2>
                <p className="text-[11px] text-slate-400">
                  Monitorização em tempo real com alertas estritos de renovação
                </p>
              </div>
            </div>
          </div>

          {categorizedSubs.length === 0 ? (
            <div className="p-8 text-center text-slate-400">
              <p className="text-sm font-semibold">Nenhuma subscrição ou domínio registado.</p>
              <button
                onClick={() => {
                  setTxToEdit(null);
                  setModalOpen(true);
                }}
                className="mt-3 inline-flex items-center gap-1.5 rounded-2xl bg-cyan-500 px-4 py-2.5 min-h-[44px] text-xs font-bold text-slate-950 hover:bg-cyan-400 active:scale-95 touch-manipulation"
              >
                <Plus className="w-4 h-4" /> Adicionar Primeira Subscrição
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4">
              {categorizedSubs.map((sub) => {
                const isRed = sub.radarState === 'red';
                const isYellow = sub.radarState === 'yellow';

                return (
                  <div
                    key={sub.id}
                    className={`rounded-3xl p-4 sm:p-5 border transition-all flex flex-col justify-between ${
                      isRed
                        ? 'border-rose-500/60 bg-gradient-to-b from-rose-950/30 to-slate-900/90 shadow-lg shadow-rose-500/10 ring-1 ring-rose-500/30'
                        : isYellow
                        ? 'border-amber-500/50 bg-gradient-to-b from-amber-950/20 to-slate-900/90 shadow-lg shadow-amber-500/5'
                        : 'border-slate-800 bg-slate-900/60 hover:border-slate-700'
                    }`}
                  >
                    <div>
                      {/* Top Header */}
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1.5">
                          {/* 3-State Radar Indicator Light */}
                          <span
                            className={`flex h-2.5 w-2.5 rounded-full ${
                              isRed
                                ? 'bg-rose-500 ring-4 ring-rose-500/20 animate-ping'
                                : isYellow
                                ? 'bg-amber-400 ring-4 ring-amber-400/20 animate-pulse'
                                : 'bg-slate-500'
                            }`}
                          />
                          <span className="rounded-lg bg-slate-800/80 px-2 py-0.5 text-[10px] font-bold text-slate-300 border border-slate-700">
                            {sub.frequency === 'yearly'
                              ? 'Anual'
                              : sub.frequency === 'quarterly'
                              ? 'Trimestral'
                              : 'Mensal'}
                          </span>
                        </div>

                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => {
                              setTxToEdit(sub);
                              setModalOpen(true);
                            }}
                            className="rounded-xl border border-slate-700 p-2 min-h-[36px] min-w-[36px] flex items-center justify-center text-slate-400 hover:text-white active:scale-95 touch-manipulation"
                            title="Editar"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => {
                              if (confirm(`Pretende eliminar a subscrição "${sub.description}"?`)) {
                                deleteTransaction(sub.id);
                              }
                            }}
                            className="rounded-xl border border-slate-700 p-2 min-h-[36px] min-w-[36px] flex items-center justify-center text-slate-400 hover:text-rose-400 active:scale-95 touch-manipulation"
                            title="Eliminar"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {/* Title & Amount */}
                      <div className="mt-3">
                        <div className="flex items-center gap-1.5">
                          {sub.category === 'Domínios & Servidores' ? (
                            <Globe className="w-4 h-4 text-cyan-400 shrink-0" />
                          ) : (
                            <Server className="w-4 h-4 text-slate-400 shrink-0" />
                          )}
                          <h3 className="text-sm font-bold text-white line-clamp-1">{sub.description}</h3>
                        </div>
                        <p className="text-xl font-mono-numeric font-extrabold text-cyan-300 mt-1">
                          {privacyMode ? '••••' : formatCurrency(sub.amount, profile.currency)}
                          <span className="text-xs font-normal text-slate-400 ml-1">
                            /{sub.frequency === 'yearly' ? 'ano' : 'mês'}
                          </span>
                        </p>
                      </div>

                      {/* Renewal Date & Strict 3-State Badge */}
                      <div className="mt-3 flex items-center justify-between text-xs pt-3 border-t border-slate-800/80">
                        <div className="flex items-center gap-1.5 text-slate-400 text-[11px]">
                          <Calendar className="w-3.5 h-3.5 text-slate-400" />
                          <span>Renova: {sub.renewalDate || sub.date}</span>
                        </div>

                        {sub.daysLeft !== null && (
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold flex items-center gap-1 ${
                              isRed
                                ? 'bg-rose-500 text-white shadow-md shadow-rose-500/30'
                                : isYellow
                                ? 'bg-amber-400 text-slate-950 font-black shadow-md shadow-amber-400/20'
                                : 'bg-slate-800 text-slate-300 border border-slate-700'
                            }`}
                          >
                            {isRed ? (
                              <>
                                <AlertTriangle className="w-3 h-3 text-white" />
                                <span>{sub.daysLeft === 0 ? 'VENCE HOJE!' : 'VENCIDO!'}</span>
                              </>
                            ) : isYellow ? (
                              <span>EM {sub.daysLeft} DIAS</span>
                            ) : (
                              <span>{sub.daysLeft} dias</span>
                            )}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Google Calendar Action Button */}
                    <div className="mt-4 pt-3 border-t border-slate-800/80">
                      <button
                        onClick={() => handleAddToCalendar(sub)}
                        className="w-full flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 py-2.5 min-h-[44px] text-xs font-semibold text-white shadow-md shadow-blue-600/20 hover:from-blue-500 hover:to-indigo-500 transition active:scale-95 touch-manipulation"
                        title="Adicionar evento e lembrete ao Google Calendar"
                      >
                        <CalendarPlus className="w-4 h-4 text-cyan-300" />
                        <span>📅 Lembrete no Google Calendar</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <TransactionModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        transactionToEdit={txToEdit}
        defaultType="expense"
      />
    </>
  );
};

export const SubscriptionsManager = memo(SubscriptionsManagerComponent);
