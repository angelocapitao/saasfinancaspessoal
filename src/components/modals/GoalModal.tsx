import React, { useState, useEffect } from 'react';
import { X, Target, Calendar, DollarSign } from 'lucide-react';
import { FinancialGoal } from '../../types/finance';
import { useFinance } from '../../context/FinanceContext';

interface GoalModalProps {
  isOpen: boolean;
  onClose: () => void;
  goalToEdit?: FinancialGoal | null;
}

export const GoalModal: React.FC<GoalModalProps> = ({ isOpen, onClose, goalToEdit }) => {
  const { addGoal, updateGoal, profile } = useFinance();

  const [title, setTitle] = useState('');
  const [targetAmount, setTargetAmount] = useState('');
  const [currentAmount, setCurrentAmount] = useState('0');
  const [category, setCategory] = useState('Poupança');
  const [deadlineDate, setDeadlineDate] = useState('');
  const [iconName, setIconName] = useState('Target');
  const [colorTheme, setColorTheme] = useState('cyan');

  useEffect(() => {
    if (isOpen) {
      if (goalToEdit) {
        setTitle(goalToEdit.title);
        setTargetAmount(goalToEdit.targetAmount.toString());
        setCurrentAmount(goalToEdit.currentAmount.toString());
        setCategory(goalToEdit.category);
        setDeadlineDate(goalToEdit.deadlineDate || '');
        setIconName(goalToEdit.iconName || 'Target');
        setColorTheme(goalToEdit.colorTheme || 'cyan');
      } else {
        setTitle('');
        setTargetAmount('');
        setCurrentAmount('0');
        setCategory('Poupança');
        const defaultDate = new Date();
        defaultDate.setMonth(defaultDate.getMonth() + 6);
        setDeadlineDate(defaultDate.toISOString().split('T')[0]);
        setIconName('Target');
        setColorTheme('cyan');
      }
    }
  }, [isOpen, goalToEdit]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const target = parseFloat(targetAmount);
    const current = parseFloat(currentAmount) || 0;
    if (isNaN(target) || target <= 0) return;

    if (goalToEdit) {
      updateGoal({
        ...goalToEdit,
        title,
        targetAmount: target,
        currentAmount: current,
        category,
        deadlineDate,
        iconName,
        colorTheme,
        isCompleted: current >= target,
      });
    } else {
      addGoal({
        title,
        targetAmount: target,
        currentAmount: current,
        category,
        deadlineDate,
        iconName,
        colorTheme,
        isCompleted: current >= target,
      });
    }

    onClose();
  };

  return (
    <div className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/80 p-4 backdrop-blur-md animate-fadeIn">
      <div className="w-full max-w-md rounded-3xl border border-cyan-500/30 bg-[#0c1427] p-6 shadow-2xl text-slate-100">
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-400">
              <Target className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">
                {goalToEdit ? 'Editar Meta Financeira' : 'Nova Meta Financeira'}
              </h2>
              <p className="text-xs text-slate-400">Defina o seu objetivo de poupança ou investimento</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-xl p-2 text-slate-400 hover:bg-slate-800 hover:text-white transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label className="text-xs font-medium text-slate-400">Nome do Objetivo</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="mt-1.5 w-full rounded-2xl bg-slate-900 border border-slate-700 px-4 py-2.5 text-sm text-white focus:border-cyan-400 focus:outline-none"
              placeholder="Ex: Férias de Verão, Fundo de Emergência, Entrada de Carro..."
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-slate-400">Valor Alvo ({profile.currency})</label>
              <div className="relative mt-1.5">
                <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="number"
                  step="1"
                  min="1"
                  value={targetAmount}
                  onChange={(e) => setTargetAmount(e.target.value)}
                  className="w-full rounded-2xl bg-slate-900 border border-slate-700 pl-8 pr-3 py-2 text-sm font-mono-numeric font-bold text-white focus:border-cyan-400 focus:outline-none"
                  placeholder="5000"
                  required
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-medium text-slate-400">Valor Já Acumulado</label>
              <div className="relative mt-1.5">
                <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="number"
                  step="1"
                  min="0"
                  value={currentAmount}
                  onChange={(e) => setCurrentAmount(e.target.value)}
                  className="w-full rounded-2xl bg-slate-900 border border-slate-700 pl-8 pr-3 py-2 text-sm font-mono-numeric font-bold text-white focus:border-cyan-400 focus:outline-none"
                  placeholder="0"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-slate-400">Data Limite Desejada</label>
              <div className="relative mt-1.5">
                <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="date"
                  value={deadlineDate}
                  onChange={(e) => setDeadlineDate(e.target.value)}
                  className="w-full rounded-2xl bg-slate-900 border border-slate-700 pl-9 pr-3 py-2 text-xs text-white focus:border-cyan-400 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-medium text-slate-400">Categoria</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="mt-1.5 w-full rounded-2xl bg-slate-900 border border-slate-700 px-3 py-2 text-xs text-white focus:border-cyan-400 focus:outline-none"
              >
                <option value="Emergência">Emergência / Segurança</option>
                <option value="Lazer">Lazer & Viagens</option>
                <option value="Investimento">Investimentos</option>
                <option value="Património">Património & Imóveis</option>
                <option value="Sonhos">Sonhos Pessoais</option>
                <option value="Educação">Educação & Carreira</option>
              </select>
            </div>
          </div>

          {/* Theme selection */}
          <div>
            <label className="text-xs font-medium text-slate-400">Cor de Destaque</label>
            <div className="mt-2 flex gap-2">
              {[
                { id: 'cyan', bg: 'bg-cyan-500' },
                { id: 'blue', bg: 'bg-blue-500' },
                { id: 'emerald', bg: 'bg-emerald-500' },
                { id: 'indigo', bg: 'bg-indigo-500' },
                { id: 'amber', bg: 'bg-amber-500' },
                { id: 'rose', bg: 'bg-rose-500' },
              ].map((theme) => (
                <button
                  key={theme.id}
                  type="button"
                  onClick={() => setColorTheme(theme.id)}
                  className={`h-7 w-7 rounded-full ${theme.bg} transition-all ${
                    colorTheme === theme.id ? 'ring-2 ring-white ring-offset-2 ring-offset-slate-900 scale-110' : 'opacity-60 hover:opacity-100'
                  }`}
                />
              ))}
            </div>
          </div>

          <div className="mt-6 flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-2xl border border-slate-700 px-5 py-2.5 text-xs font-medium text-slate-300 hover:bg-slate-800 transition"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="rounded-2xl bg-gradient-to-r from-cyan-500 to-blue-600 px-6 py-2.5 text-xs font-bold text-white shadow-lg shadow-cyan-500/25 hover:from-cyan-400 hover:to-blue-500 transition active:scale-95"
            >
              {goalToEdit ? 'Atualizar Meta' : 'Criar Meta'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
