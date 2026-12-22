import React, { useState, memo } from 'react';
import {
  Target,
  Plus,
  Shield,
  Plane,
  TrendingUp,
  Home,
  CheckCircle2,
  Calendar,
  Trash2,
  Edit2,
} from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import { formatCurrency } from '../lib/storage';
import { FinancialGoal } from '../types/finance';
import { GoalModal } from './modals/GoalModal';

const ICON_MAP: Record<string, any> = {
  Shield: Shield,
  Plane: Plane,
  TrendingUp: TrendingUp,
  Home: Home,
  Target: Target,
};

export const GoalsSectionComponent: React.FC = () => {
  const { goals, contributeToGoal, deleteGoal, profile, privacyMode } = useFinance();
  const [modalOpen, setModalOpen] = useState(false);
  const [goalToEdit, setGoalToEdit] = useState<FinancialGoal | null>(null);

  // Quick contribute state
  const [contributeGoalId, setContributeGoalId] = useState<string | null>(null);
  const [contributeAmount, setContributeAmount] = useState('100');
  const [deductSource, setDeductSource] = useState<'saldoPos' | 'salvaguarda' | 'none'>('saldoPos');

  const handleOpenNew = () => {
    setGoalToEdit(null);
    setModalOpen(true);
  };

  const handleOpenEdit = (goal: FinancialGoal) => {
    setGoalToEdit(goal);
    setModalOpen(true);
  };

  const handleQuickContribute = (goalId: string) => {
    const val = parseFloat(contributeAmount);
    if (!isNaN(val) && val > 0) {
      contributeToGoal(goalId, val, deductSource);
      setContributeGoalId(null);
      setContributeAmount('100');
    }
  };

  return (
    <>
      <div className="space-y-4 sm:space-y-5 transform-gpu">
        {/* Section Header */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-2xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 shrink-0">
              <Target className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-bold text-white">Objetivos & Metas Financeiras</h2>
              <p className="text-[11px] text-slate-400">
                Acompanhe e aloque capital para a sua reserva e sonhos
              </p>
            </div>
          </div>

          <button
            onClick={handleOpenNew}
            className="flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-cyan-500 to-blue-600 px-4 py-2.5 min-h-[44px] text-xs font-bold text-white shadow-lg shadow-cyan-500/20 hover:from-cyan-400 hover:to-blue-500 transition active:scale-95 touch-manipulation"
          >
            <Plus className="w-4 h-4" />
            <span>Criar Nova Meta</span>
          </button>
        </div>

        {/* Goals Grid */}
        {goals.length === 0 ? (
          <div className="rounded-3xl glass-panel p-8 text-center text-slate-400">
            <p className="text-sm font-semibold">Nenhum objetivo financeiro criado ainda.</p>
            <button
              onClick={handleOpenNew}
              className="mt-3 inline-flex items-center gap-1.5 rounded-2xl bg-cyan-500 px-4 py-2.5 min-h-[44px] text-xs font-bold text-slate-950 hover:bg-cyan-400 active:scale-95 touch-manipulation"
            >
              <Plus className="w-4 h-4" /> Criar Primeiro Objetivo
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
            {goals.map((goal) => {
              const Icon = ICON_MAP[goal.iconName || 'Target'] || Target;
              const progress = Math.min(100, Math.round((goal.currentAmount / goal.targetAmount) * 100));
              const isFinished = goal.currentAmount >= goal.targetAmount;

              const themeColors = {
                cyan: 'from-cyan-500 to-blue-600 border-cyan-500/30 text-cyan-400 shadow-cyan-500/20',
                blue: 'from-blue-600 to-indigo-600 border-blue-500/30 text-blue-400 shadow-blue-500/20',
                emerald: 'from-emerald-500 to-teal-600 border-emerald-500/30 text-emerald-400 shadow-emerald-500/20',
                indigo: 'from-indigo-600 to-purple-600 border-indigo-500/30 text-indigo-400 shadow-indigo-500/20',
                amber: 'from-amber-500 to-orange-600 border-amber-500/30 text-amber-400 shadow-amber-500/20',
                rose: 'from-rose-500 to-pink-600 border-rose-500/30 text-rose-400 shadow-rose-500/20',
              }[goal.colorTheme || 'cyan'] || 'from-cyan-500 to-blue-600 border-cyan-500/30 text-cyan-400 shadow-cyan-500/20';

              return (
                <div
                  key={goal.id}
                  className="group relative overflow-hidden rounded-3xl glass-card-interactive p-4 sm:p-5 flex flex-col justify-between"
                >
                  {isFinished && (
                    <div className="absolute -right-8 -top-8 h-28 w-28 rounded-full bg-emerald-500/20 blur-2xl pointer-events-none" />
                  )}

                  <div>
                    {/* Top card bar */}
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <div
                          className={`flex h-10 w-10 items-center justify-center rounded-2xl bg-slate-900/80 border ${themeColors}`}
                        >
                          <Icon className="w-5 h-5" />
                        </div>
                        <div>
                          <span className="text-[10px] uppercase font-bold text-slate-400">
                            {goal.category}
                          </span>
                          <h3 className="text-sm font-bold text-white line-clamp-1">{goal.title}</h3>
                        </div>
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => handleOpenEdit(goal)}
                          className="rounded-xl border border-slate-700 p-2 min-h-[36px] min-w-[36px] flex items-center justify-center text-slate-400 hover:text-white active:scale-95 touch-manipulation"
                          title="Editar"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => {
                            if (confirm(`Pretende eliminar a meta "${goal.title}"?`)) {
                              deleteGoal(goal.id);
                            }
                          }}
                          className="rounded-xl border border-slate-700 p-2 min-h-[36px] min-w-[36px] flex items-center justify-center text-slate-400 hover:text-rose-400 active:scale-95 touch-manipulation"
                          title="Eliminar"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Amounts & Percentage */}
                    <div className="mt-4">
                      <div className="flex items-baseline justify-between font-mono-numeric">
                        <span className="text-xl font-bold text-white">
                          {privacyMode ? '••••' : formatCurrency(goal.currentAmount, profile.currency)}
                        </span>
                        <span className="text-xs text-slate-400 font-semibold">
                          de {privacyMode ? '••••' : formatCurrency(goal.targetAmount, profile.currency)}
                        </span>
                      </div>

                      {/* Progress Bar */}
                      <div className="mt-2 space-y-1">
                        <div className="flex justify-between text-[11px] font-semibold">
                          <span className={isFinished ? 'text-emerald-400 font-bold' : 'text-cyan-400'}>
                            {progress}% Concluído
                          </span>
                          {goal.deadlineDate && (
                            <span className="text-slate-500 flex items-center gap-1">
                              <Calendar className="w-3 h-3" />
                              {goal.deadlineDate}
                            </span>
                          )}
                        </div>
                        <div className="h-2 w-full rounded-full bg-slate-900 overflow-hidden border border-slate-800">
                          <div
                            className={`h-full rounded-full bg-gradient-to-r ${themeColors} transition-all duration-500`}
                            style={{ width: `${progress}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Bottom Action: Allocate / Celebrate */}
                  <div className="mt-4 pt-3 border-t border-slate-800/80">
                    {contributeGoalId === goal.id ? (
                      <div className="space-y-2 rounded-2xl bg-slate-900/90 p-2.5 border border-cyan-500/30 animate-fadeIn">
                        <div className="flex items-center justify-between text-[10px] text-slate-400 font-medium">
                          <span>Aporte:</span>
                          <select
                            value={deductSource}
                            onChange={(e: any) => setDeductSource(e.target.value)}
                            className="rounded-lg bg-slate-950 px-2 py-1 text-[11px] text-slate-300 border border-slate-800"
                          >
                            <option value="saldoPos">Debitar Saldo POS</option>
                            <option value="salvaguarda">Debitar Salvaguarda</option>
                            <option value="none">Sem débito</option>
                          </select>
                        </div>

                        <div className="flex items-center gap-2">
                          <input
                            type="number"
                            step="10"
                            min="1"
                            value={contributeAmount}
                            onChange={(e) => setContributeAmount(e.target.value)}
                            className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 min-h-[40px] text-xs font-mono-numeric font-bold text-white focus:outline-none focus:border-cyan-400"
                          />
                          <button
                            onClick={() => handleQuickContribute(goal.id)}
                            className="rounded-xl bg-cyan-500 px-4 py-2 min-h-[40px] text-xs font-bold text-slate-950 hover:bg-cyan-400 active:scale-95 touch-manipulation"
                          >
                            OK
                          </button>
                          <button
                            onClick={() => setContributeGoalId(null)}
                            className="rounded-xl bg-slate-800 px-3 py-2 min-h-[40px] text-xs text-slate-400 hover:text-white touch-manipulation"
                          >
                            ✕
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between gap-2">
                        {isFinished ? (
                          <div className="w-full flex items-center justify-center gap-1.5 py-2 min-h-[44px] text-xs font-bold text-emerald-400 bg-emerald-950/30 rounded-2xl border border-emerald-500/30">
                            <CheckCircle2 className="w-4 h-4" />
                            <span>Meta Atingida! 🎉</span>
                          </div>
                        ) : (
                          <button
                            onClick={() => setContributeGoalId(goal.id)}
                            className="w-full flex items-center justify-center gap-1.5 rounded-2xl border border-cyan-500/25 bg-cyan-950/40 py-2.5 min-h-[44px] text-xs font-semibold text-cyan-300 hover:bg-cyan-900/50 transition active:scale-95 touch-manipulation"
                          >
                            <Plus className="w-4 h-4" />
                            <span>Alocar Valor</span>
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <GoalModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        goalToEdit={goalToEdit}
      />
    </>
  );
};

export const GoalsSection = memo(GoalsSectionComponent);
