import React, { useState, useMemo, useEffect, memo } from 'react';
import {
  Target,
  PiggyBank,
  Plus,
  Check,
  Edit2,
  Trash2,
  Calendar,
  FileText,
  X,
  Coins,
  Sparkles,
  ArrowUpRight,
} from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import { MetaPoupancaRegisto } from '../types/finance';

const formatEuro = (val: number): string => {
  return new Intl.NumberFormat('pt-PT', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(val || 0);
};

export const MetaPoupancaManagerComponent: React.FC = () => {
  const {
    metaPoupancaDados,
    updateMetaPoupancaTarget,
    addMetaPoupancaRegisto,
    updateMetaPoupancaRegisto,
    deleteMetaPoupancaRegisto,
    privacyMode,
  } = useFinance();

  const { metaDefinida, registos } = metaPoupancaDados;

  // Direct editable target state
  const [targetInput, setTargetInput] = useState<string>(
    metaDefinida > 0 ? metaDefinida.toString() : ''
  );
  const [targetSaved, setTargetSaved] = useState(false);

  useEffect(() => {
    setTargetInput(metaDefinida > 0 ? metaDefinida.toString() : '');
  }, [metaDefinida]);

  // Add reinforcement form state
  const [amountInput, setAmountInput] = useState('');
  const [dateInput, setDateInput] = useState(new Date().toISOString().split('T')[0]);
  const [noteInput, setNoteInput] = useState('');
  const [registoSaved, setRegistoSaved] = useState(false);

  // Edit modal state
  const [editingReg, setEditingReg] = useState<MetaPoupancaRegisto | null>(null);
  const [editAmount, setEditAmount] = useState('');
  const [editDate, setEditDate] = useState('');
  const [editNote, setEditNote] = useState('');

  // Chronological order (oldest first -> newest reinforcement at bottom)
  const chronologicalRegistos = useMemo(() => {
    return [...registos].sort((a, b) => {
      if (a.date !== b.date) return a.date.localeCompare(b.date);
      return (a.createdAt || '').localeCompare(b.createdAt || '');
    });
  }, [registos]);

  // Real Euro Totals (Zero percentages displayed)
  const { totalAcumulado, diferencaMeta, isMetaAtingida, excedenteMeta, emFalta } = useMemo(() => {
    const soma = registos.reduce((acc, r) => acc + (Number(r.amount) || 0), 0);
    const total = Math.round(soma * 100) / 100;
    const diff = Math.round((metaDefinida - total) * 100) / 100;
    const atingida = metaDefinida > 0 && total >= metaDefinida;
    const acima = atingida ? Math.round((total - metaDefinida) * 100) / 100 : 0;
    const falta = metaDefinida > 0 && !atingida ? Math.max(0, diff) : 0;

    return {
      totalAcumulado: total,
      diferencaMeta: diff,
      isMetaAtingida: atingida,
      excedenteMeta: acima,
      emFalta: falta,
    };
  }, [registos, metaDefinida]);

  // Visual bar width ratio (CSS width only; no percentage text anywhere)
  const barRatio = useMemo(() => {
    if (metaDefinida <= 0) return 0;
    return Math.min(100, Math.max(0, (totalAcumulado / metaDefinida) * 100));
  }, [totalAcumulado, metaDefinida]);

  const handleSaveTarget = async (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = parseFloat(targetInput.replace(',', '.'));
    if (isNaN(numeric) || numeric < 0) return;
    await updateMetaPoupancaTarget(numeric);
    setTargetSaved(true);
    setTimeout(() => setTargetSaved(false), 2000);
  };

  const handleAddRegisto = async (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = parseFloat(amountInput.replace(',', '.'));
    if (isNaN(numeric) || numeric <= 0) return;

    await addMetaPoupancaRegisto({
      amount: numeric,
      date: dateInput || new Date().toISOString().split('T')[0],
      note: noteInput.trim() || (registos.length === 0 ? 'Valor inicial' : 'Reforço'),
    });

    setAmountInput('');
    setNoteInput('');
    setRegistoSaved(true);
    setTimeout(() => setRegistoSaved(false), 2000);
  };

  const openEditModal = (reg: MetaPoupancaRegisto) => {
    setEditingReg(reg);
    setEditAmount(reg.amount.toString());
    setEditDate(reg.date);
    setEditNote(reg.note);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingReg) return;
    const numeric = parseFloat(editAmount.replace(',', '.'));
    if (isNaN(numeric) || numeric <= 0) return;

    await updateMetaPoupancaRegisto({
      ...editingReg,
      amount: numeric,
      date: editDate || editingReg.date,
      note: editNote.trim() || 'Reforço',
    });

    setEditingReg(null);
  };

  // Dynamic exact phrase in real euros
  const dynamicStatusPhrase = useMemo(() => {
    if (metaDefinida <= 0) {
      return 'Define uma meta em euros (€) para acompanhar quanto falta atingir';
    }
    if (isMetaAtingida) {
      const aboveText = privacyMode ? '••••' : `+${formatEuro(excedenteMeta)} €`;
      return `Meta atingida! (${aboveText} acima do objetivo)`;
    }
    const missingText = privacyMode ? '••••' : `${formatEuro(emFalta)} €`;
    if (registos.length > 1) {
      return `Agora faltam ${missingText} para atingir a meta`;
    }
    return `Faltam ${missingText} para atingir a meta`;
  }, [metaDefinida, isMetaAtingida, excedenteMeta, emFalta, registos.length, privacyMode]);

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* HEADER */}
      <div className="rounded-3xl glass-panel-glow p-5 sm:p-6 border border-cyan-500/30 bg-gradient-to-r from-[#091523]/95 via-[#0b1b2b]/95 to-[#09121e]/95">
        <div className="flex items-start gap-3.5">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-cyan-500/15 border border-cyan-500/40 text-cyan-400 shrink-0 shadow-lg shadow-cyan-500/15">
            <Target className="w-6 h-6" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-lg sm:text-xl font-extrabold text-white tracking-tight">
                🎯 Meta & Poupança
              </h1>
              <span className="rounded-lg bg-cyan-500/15 border border-cyan-500/35 px-2.5 py-0.5 text-[11px] font-bold text-cyan-300">
                Valores Reais em Euros (€)
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-300">
              Acompanhamento contínuo por reforços em valores reais (€), totalmente independente da Salvaguarda e com gravação isolada no Puter KV.
            </p>
          </div>
        </div>
      </div>

      {/* 3 INDICADORES CLAROS E DIRETOS NO TOPO */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* 1. Total Acumulado (€) */}
        <div className="lg:col-span-4 rounded-3xl glass-panel p-5 border border-cyan-500/25 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Total Acumulado (€)
            </span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-cyan-500/15 border border-cyan-500/30 text-cyan-400">
              <PiggyBank className="w-4 h-4" />
            </div>
          </div>
          <div className="my-3">
            <p className="text-2xl sm:text-3xl font-extrabold font-mono-numeric text-white tracking-tight">
              {privacyMode ? '••••' : `${formatEuro(totalAcumulado)} €`}
            </p>
          </div>
          <p className="text-[11px] text-slate-400">
            Soma contínua de {registos.length} {registos.length === 1 ? 'registo' : 'registos'} de poupança
          </p>
        </div>

        {/* 2. Meta Definida (€) — Campo + Botão Direto */}
        <div className="lg:col-span-4 rounded-3xl glass-panel p-5 border border-blue-500/25 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Meta Definida (€)
            </span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-500/15 border border-blue-500/30 text-blue-400">
              <Coins className="w-4 h-4" />
            </div>
          </div>

          <form onSubmit={handleSaveTarget} className="mt-2.5 space-y-2.5">
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-bold text-cyan-400">
                  €
                </span>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={targetInput}
                  onChange={(e) => setTargetInput(e.target.value)}
                  placeholder="Ex: 356.62"
                  className="w-full rounded-2xl bg-slate-900 border border-slate-700 pl-8 pr-3 py-2.5 min-h-[44px] text-base font-mono-numeric font-extrabold text-white placeholder:text-slate-600 focus:border-cyan-400 focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className={`flex items-center justify-center gap-1.5 rounded-2xl px-4 py-2.5 min-h-[44px] text-xs font-bold transition active:scale-95 touch-manipulation shrink-0 ${
                  targetSaved
                    ? 'bg-emerald-500 text-slate-950'
                    : 'bg-cyan-500/20 border border-cyan-500/40 text-cyan-200 hover:bg-cyan-500/30'
                }`}
              >
                {targetSaved ? (
                  <>
                    <Check className="w-4 h-4" />
                    <span>Guardada</span>
                  </>
                ) : (
                  <span>Definir Meta</span>
                )}
              </button>
            </div>
            <p className="text-[11px] text-slate-400">
              Objetivo atual:{' '}
              <span className="font-mono-numeric font-bold text-slate-200">
                {privacyMode ? '••••' : `${formatEuro(metaDefinida)} €`}
              </span>
            </p>
          </form>
        </div>

        {/* 3. Valor em Falta (Destaque Principal) */}
        <div
          className={`lg:col-span-4 rounded-3xl p-5 border flex flex-col justify-between shadow-xl ${
            isMetaAtingida
              ? 'glass-panel-glow border-emerald-500/45 bg-gradient-to-br from-emerald-950/45 via-[#0c1b29]/95 to-cyan-950/30 shadow-emerald-500/10'
              : 'glass-panel-glow border-amber-500/35 bg-gradient-to-br from-[#101829]/95 via-[#0d192c]/95 to-amber-950/20 shadow-amber-500/5'
          }`}
        >
          <div className="flex items-center justify-between">
            <span
              className={`text-xs font-bold uppercase tracking-wider ${
                isMetaAtingida ? 'text-emerald-300' : 'text-amber-300'
              }`}
            >
              Valor em Falta
            </span>
            <div
              className={`flex h-9 w-9 items-center justify-center rounded-xl border ${
                isMetaAtingida
                  ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300'
                  : 'bg-amber-500/20 border-amber-500/40 text-amber-300'
              }`}
            >
              <Sparkles className="w-4 h-4" />
            </div>
          </div>

          <div className="my-2.5">
            <p
              className={`text-2xl sm:text-3xl font-black font-mono-numeric tracking-tight ${
                isMetaAtingida ? 'text-emerald-400' : 'text-white'
              }`}
            >
              {metaDefinida <= 0
                ? '0,00 €'
                : isMetaAtingida
                ? privacyMode
                  ? '••••'
                  : `+${formatEuro(excedenteMeta)} €`
                : privacyMode
                ? '••••'
                : `${formatEuro(Math.max(0, diferencaMeta))} €`}
            </p>

            <p
              className={`mt-2 rounded-2xl border px-3.5 py-2.5 text-xs sm:text-sm font-bold leading-snug ${
                isMetaAtingida
                  ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-100'
                  : 'bg-slate-900/80 border-slate-700/80 text-slate-100'
              }`}
            >
              {dynamicStatusPhrase}
            </p>
          </div>
        </div>
      </div>

      {/* BARRA DE PROGRESSO VISUAL EM EUROS REAIS (ZERO PERCENTAGENS) */}
      <div className="rounded-3xl glass-panel p-5 border border-slate-800 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Progresso Real em Euros
          </span>
          <span className="text-sm sm:text-base font-extrabold font-mono-numeric text-white">
            {privacyMode
              ? '•••• / ••••'
              : `${formatEuro(totalAcumulado)} € / ${formatEuro(metaDefinida)} €`}
          </span>
        </div>

        <div className="relative h-7 w-full overflow-hidden rounded-2xl bg-slate-900 border border-slate-800">
          <div
            className={`h-full rounded-2xl transition-all duration-500 ${
              isMetaAtingida
                ? 'bg-gradient-to-r from-emerald-500 to-cyan-400'
                : 'bg-gradient-to-r from-cyan-500 to-blue-600'
            }`}
            style={{ width: `${barRatio}%` }}
          />
          <div className="absolute inset-0 flex items-center justify-center px-3 text-[11px] font-extrabold font-mono-numeric text-white drop-shadow">
            {privacyMode
              ? '•••• / ••••'
              : `${formatEuro(totalAcumulado)} € / ${formatEuro(metaDefinida)} €`}
          </div>
        </div>
      </div>

      {/* FORMULÁRIO "+ REGISTAR VALOR / REFORÇO" */}
      <div className="rounded-3xl glass-panel p-5 sm:p-6 border border-cyan-500/25">
        <div className="flex items-center gap-2.5 border-b border-slate-800 pb-3.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-cyan-500/15 border border-cyan-500/35 text-cyan-400">
            <Plus className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm sm:text-base font-extrabold text-white">
              + Registar Valor / Reforço
            </h2>
            <p className="text-[11px] text-slate-400">
              Cada novo reforço soma diretamente ao Total Acumulado existente sem substituir os anteriores
            </p>
          </div>
        </div>

        <form onSubmit={handleAddRegisto} className="mt-4 grid grid-cols-1 md:grid-cols-12 gap-3.5 items-end">
          <div className="md:col-span-3">
            <label className="text-xs font-semibold text-slate-300">
              Valor (€) <span className="text-rose-400">*</span>
            </label>
            <div className="relative mt-1.5">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-bold text-emerald-400">
                €
              </span>
              <input
                type="number"
                step="0.01"
                min="0.01"
                value={amountInput}
                onChange={(e) => setAmountInput(e.target.value)}
                placeholder="Ex: 156.62"
                className="w-full rounded-2xl bg-slate-900 border border-slate-700 pl-8 pr-4 py-2.5 min-h-[44px] text-sm font-mono-numeric font-bold text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
                required
              />
            </div>
          </div>

          <div className="md:col-span-3">
            <label className="text-xs font-semibold text-slate-300">Data / Mês</label>
            <div className="relative mt-1.5">
              <Calendar className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
              <input
                type="date"
                value={dateInput}
                onChange={(e) => setDateInput(e.target.value)}
                className="w-full rounded-2xl bg-slate-900 border border-slate-700 pl-10 pr-4 py-2.5 min-h-[44px] text-xs text-white focus:border-cyan-400 focus:outline-none"
                required
              />
            </div>
          </div>

          <div className="md:col-span-4">
            <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-300">
              <FileText className="w-3.5 h-3.5 text-slate-400" />
              Nota / Descrição (Opcional)
            </label>
            <input
              type="text"
              value={noteInput}
              onChange={(e) => setNoteInput(e.target.value)}
              placeholder='Ex: "Valor inicial", "Reforço Novembro"'
              className="mt-1.5 w-full rounded-2xl bg-slate-900 border border-slate-700 px-4 py-2.5 min-h-[44px] text-xs sm:text-sm text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
            />
          </div>

          <div className="md:col-span-2">
            <button
              type="submit"
              className={`w-full flex items-center justify-center gap-1.5 rounded-2xl px-4 py-2.5 min-h-[44px] text-xs font-bold text-white transition active:scale-95 touch-manipulation ${
                registoSaved
                  ? 'bg-emerald-600'
                  : 'bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 shadow-lg shadow-cyan-500/25'
              }`}
            >
              {registoSaved ? (
                <>
                  <Check className="w-4 h-4" />
                  <span>Somado!</span>
                </>
              ) : (
                <>
                  <Plus className="w-4 h-4" />
                  <span>Registar</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>

      {/* HISTÓRICO EDITÁVEL DE REGISTOS (CRONOLÓGICO) */}
      <div className="rounded-3xl glass-panel overflow-hidden border border-slate-800">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-5 py-4 border-b border-slate-800 bg-slate-900/50">
          <div>
            <h2 className="text-base font-bold text-white">
              Histórico Editável de Registos
            </h2>
            <p className="text-xs text-slate-400">
              Todos os valores e reforços por ordem cronológica, gravados no Puter KV
            </p>
          </div>
          <span className="self-start sm:self-auto rounded-xl bg-slate-800 border border-slate-700 px-3 py-1 text-xs font-bold text-slate-200 font-mono-numeric">
            {chronologicalRegistos.length} {chronologicalRegistos.length === 1 ? 'registo' : 'registos'}
          </span>
        </div>

        {chronologicalRegistos.length === 0 ? (
          <div className="p-10 text-center text-slate-400">
            <Target className="w-8 h-8 text-cyan-400/60 mx-auto mb-2" />
            <p className="text-sm font-semibold text-slate-300">
              Ainda não registaste nenhum valor ou reforço neste separador.
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Define a tua meta acima e adiciona o teu primeiro valor em euros (€).
            </p>
          </div>
        ) : (
          <>
            {/* Mobile Cards (< md) */}
            <div className="md:hidden divide-y divide-slate-800/70">
              {chronologicalRegistos.map((reg) => (
                <div key={reg.id} className="p-4 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2.5">
                      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-cyan-500/15 border border-cyan-500/35 text-cyan-400 shrink-0">
                        <ArrowUpRight className="w-4 h-4" />
                      </div>
                      <div>
                        <p className="text-sm font-bold text-white">{reg.note}</p>
                        <p className="text-[11px] text-slate-400 font-mono-numeric mt-0.5">
                          {reg.date}
                        </p>
                      </div>
                    </div>
                    <p className="text-base font-extrabold font-mono-numeric text-emerald-400 shrink-0">
                      +{privacyMode ? '••••' : `${formatEuro(reg.amount)} €`}
                    </p>
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => openEditModal(reg)}
                      className="flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800/80 px-3 py-1.5 min-h-[38px] text-xs font-semibold text-slate-200 hover:bg-slate-700 touch-manipulation"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                      <span>Editar</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (confirm(`Pretende apagar o registo "${reg.note}"?`)) {
                          deleteMetaPoupancaRegisto(reg.id);
                        }
                      }}
                      className="flex items-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-950/30 px-3 py-1.5 min-h-[38px] text-xs font-semibold text-rose-300 hover:bg-rose-900/40 touch-manipulation"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Apagar</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop Table (>= md) */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-300">
                <thead className="bg-slate-900/80 border-b border-slate-800 text-[11px] uppercase tracking-wider text-slate-400">
                  <tr>
                    <th className="px-5 py-3.5 font-bold">Data</th>
                    <th className="px-5 py-3.5 font-bold">Nota</th>
                    <th className="px-5 py-3.5 font-bold text-right">Valor (€)</th>
                    <th className="px-5 py-3.5 font-bold text-center">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {chronologicalRegistos.map((reg) => (
                    <tr key={reg.id} className="hover:bg-slate-800/40 transition group">
                      <td className="whitespace-nowrap px-5 py-3.5 font-mono-numeric text-slate-400">
                        {reg.date}
                      </td>
                      <td className="px-5 py-3.5 font-bold text-white">
                        <div className="flex items-center gap-2">
                          <ArrowUpRight className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                          <span>{reg.note}</span>
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5 text-right font-mono-numeric font-extrabold text-sm text-emerald-400">
                        +{privacyMode ? '••••' : `${formatEuro(reg.amount)} €`}
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditModal(reg)}
                            className="inline-flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-800/70 px-2.5 py-1.5 text-[11px] font-semibold text-slate-200 hover:bg-slate-700 hover:text-white transition touch-manipulation"
                            title="Editar"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                            <span>Editar</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (confirm(`Pretende apagar o registo "${reg.note}"?`)) {
                                deleteMetaPoupancaRegisto(reg.id);
                              }
                            }}
                            className="inline-flex items-center gap-1 rounded-xl border border-rose-500/30 bg-rose-950/30 px-2.5 py-1.5 text-[11px] font-semibold text-rose-300 hover:bg-rose-900/50 transition touch-manipulation"
                            title="Apagar"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Apagar</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      {/* EDIT REGISTO MODAL */}
      {editingReg && (
        <div className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/80 p-4 backdrop-blur-md animate-fadeIn">
          <div className="w-full max-w-md rounded-3xl border border-cyan-500/30 bg-[#0c1427] p-5 sm:p-6 shadow-2xl text-slate-100">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3.5">
              <h3 className="text-base font-bold text-white">Editar Registo de Poupança</h3>
              <button
                type="button"
                onClick={() => setEditingReg(null)}
                className="rounded-xl p-2 text-slate-400 hover:bg-slate-800 hover:text-white transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="mt-4 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-medium text-slate-400">Valor (€)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    value={editAmount}
                    onChange={(e) => setEditAmount(e.target.value)}
                    className="mt-1.5 w-full rounded-2xl bg-slate-900 border border-slate-700 px-3.5 py-2.5 min-h-[44px] text-sm font-mono-numeric font-bold text-white focus:border-cyan-400 focus:outline-none"
                    required
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-slate-400">Data</label>
                  <input
                    type="date"
                    value={editDate}
                    onChange={(e) => setEditDate(e.target.value)}
                    className="mt-1.5 w-full rounded-2xl bg-slate-900 border border-slate-700 px-3.5 py-2.5 min-h-[44px] text-xs text-white focus:border-cyan-400 focus:outline-none"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-medium text-slate-400">Nota / Descrição</label>
                <input
                  type="text"
                  value={editNote}
                  onChange={(e) => setEditNote(e.target.value)}
                  className="mt-1.5 w-full rounded-2xl bg-slate-900 border border-slate-700 px-3.5 py-2.5 min-h-[44px] text-xs text-white focus:border-cyan-400 focus:outline-none"
                  required
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingReg(null)}
                  className="rounded-2xl border border-slate-700 px-4 py-2.5 min-h-[44px] text-xs font-medium text-slate-300 hover:bg-slate-800"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="rounded-2xl bg-gradient-to-r from-cyan-500 to-blue-600 px-5 py-2.5 min-h-[44px] text-xs font-bold text-white shadow-lg shadow-cyan-500/20"
                >
                  Guardar Alterações
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export const MetaPoupancaManager = memo(MetaPoupancaManagerComponent);
