import React, { useState, useMemo, useEffect, memo } from 'react';
import {
  PiggyBank,
  CalendarCheck,
  Plus,
  Check,
  Edit2,
  Trash2,
  FlaskConical,
  RotateCcw,
  Percent,
  Sparkles,
  Calendar,
  FileText,
  X,
  ArrowUpRight,
  Coins,
  CheckCircle2,
  Landmark,
  Bell,
  Lightbulb,
} from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import {
  JurosMovimento,
  JurosMovimentoType,
  TAXA_JUROS_ANUAL,
  TAXA_JUROS_LABEL,
  DEFAULT_JUROS_DESCRIPTION,
} from '../types/finance';

const formatEuroNumber = (val: number): string => {
  return new Intl.NumberFormat('pt-PT', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(val || 0);
};

export const JurosAccountManagerComponent: React.FC = () => {
  const {
    jurosMovimentos,
    jurosDia1Pending,
    addJurosMovimento,
    updateJurosMovimento,
    deleteJurosMovimento,
    privacyMode,
  } = useFinance();

  // Form "+ Adicionar Depósito / Tranche"
  const [depositAmount, setDepositAmount] = useState('');
  const [depositDate, setDepositDate] = useState(new Date().toISOString().split('T')[0]);
  const [depositNote, setDepositNote] = useState('');
  const [depositSaved, setDepositSaved] = useState(false);
  const [showDepositReminderAlert, setShowDepositReminderAlert] = useState(false);

  // Form "💰 Registar Juros Reais Recebidos (Banco)"
  const [realInterestAmount, setRealInterestAmount] = useState('');
  const [realInterestDate, setRealInterestDate] = useState(new Date().toISOString().split('T')[0]);
  const [realInterestNote, setRealInterestNote] = useState('');
  const [realInterestSavedAmount, setRealInterestSavedAmount] = useState<number | null>(null);
  const savedTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (savedTimerRef.current) clearTimeout(savedTimerRef.current);
    };
  }, []);

  // Edit movement modal state
  const [editingMov, setEditingMov] = useState<JurosMovimento | null>(null);
  const [editAmount, setEditAmount] = useState('');
  const [editDate, setEditDate] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editType, setEditType] = useState<JurosMovimentoType>('deposito');

  // Mini-Simulador Paralelo (nunca grava no Puter KV)
  const [simAddAmount, setSimAddAmount] = useState<string>('');

  // KPIs Reais Acumulativos (2,75% TANB, 0% IRS)
  const {
    capitalTotal,
    juroPrevistoDia1,
    totalJurosRecebidos,
    totalDepositosCount,
    totalJurosCount,
  } = useMemo(() => {
    let capital = 0;
    let jurosRecebidos = 0;
    let depositosCount = 0;
    let jurosCount = 0;

    for (let i = 0; i < jurosMovimentos.length; i++) {
      const mov = jurosMovimentos[i];
      const val = Number(mov.amount) || 0;
      capital += val;
      if (mov.type === 'juro_dia_1') {
        jurosRecebidos += val;
        jurosCount += 1;
      } else {
        depositosCount += 1;
      }
    }

    const roundedCapital = Math.round(capital * 100) / 100;
    const predictedExact = roundedCapital * (TAXA_JUROS_ANUAL / 12);

    return {
      capitalTotal: roundedCapital,
      juroPrevistoDia1: predictedExact,
      totalJurosRecebidos: Math.round(jurosRecebidos * 100) / 100,
      totalDepositosCount: depositosCount,
      totalJurosCount: jurosCount,
    };
  }, [jurosMovimentos]);

  // Sorted movements (most recent date first, then newest createdAt)
  const sortedMovimentos = useMemo(() => {
    return [...jurosMovimentos].sort((a, b) => {
      if (a.date !== b.date) return b.date.localeCompare(a.date);
      return (b.createdAt || '').localeCompare(a.createdAt || '');
    });
  }, [jurosMovimentos]);

  // Mini-Simulator real-time math (TAXA_JUROS_ANUAL / 12, 0% IRS)
  const simVal = Math.max(0, parseFloat(simAddAmount.replace(',', '.')) || 0);
  const simCapital = capitalTotal + simVal;
  const simNovoJuroDia1 = simCapital * (TAXA_JUROS_ANUAL / 12);
  const simGanhoExtraMensal = Math.max(0, simNovoJuroDia1 - juroPrevistoDia1);
  const simSaldoAposJuros = simCapital + simNovoJuroDia1;

  const handleAddDeposit = async (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = parseFloat(depositAmount.replace(',', '.'));
    if (isNaN(numeric) || numeric <= 0) return;

    await addJurosMovimento({
      amount: numeric,
      date: depositDate || new Date().toISOString().split('T')[0],
      description: depositNote.trim() || 'Depósito / Tranche',
      type: 'deposito',
    });

    setDepositAmount('');
    setDepositNote('');
    setDepositSaved(true);
    setShowDepositReminderAlert(true);
    setTimeout(() => setDepositSaved(false), 2200);
  };

  const handleAddRealInterest = async (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = parseFloat(realInterestAmount.replace(',', '.'));
    if (isNaN(numeric) || numeric <= 0) return;

    const created = await addJurosMovimento({
      amount: numeric,
      date: realInterestDate || new Date().toISOString().split('T')[0],
      description: realInterestNote.trim() || DEFAULT_JUROS_DESCRIPTION,
      type: 'juro_dia_1',
    });

    setRealInterestAmount('');
    setRealInterestNote('');
    setRealInterestSavedAmount(created.amount);
    if (savedTimerRef.current) clearTimeout(savedTimerRef.current);
    savedTimerRef.current = setTimeout(() => {
      setRealInterestSavedAmount(null);
    }, 3500);
  };

  const openEditModal = (mov: JurosMovimento) => {
    setEditingMov(mov);
    setEditAmount(mov.amount.toString());
    setEditDate(mov.date);
    setEditDescription(mov.description);
    setEditType(mov.type);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMov) return;
    const numeric = parseFloat(editAmount.replace(',', '.'));
    if (isNaN(numeric) || numeric <= 0) return;

    await updateJurosMovimento({
      ...editingMov,
      amount: numeric,
      date: editDate || editingMov.date,
      description:
        editDescription.trim() ||
        (editType === 'juro_dia_1' ? DEFAULT_JUROS_DESCRIPTION : 'Depósito / Tranche'),
      type: editType,
    });

    setEditingMov(null);
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* HEADER BANNER */}
      <div className="rounded-3xl glass-panel-glow p-5 sm:p-6 border border-emerald-500/30 bg-gradient-to-r from-[#091523]/95 via-[#0b1b2b]/95 to-[#09121e]/95">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-400 shrink-0 shadow-lg shadow-emerald-500/15">
              <Percent className="w-6 h-6" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-lg sm:text-xl font-extrabold text-white tracking-tight">
                  Conta Remunerada & Juros ({TAXA_JUROS_LABEL} TANB)
                </h1>
                <span className="rounded-lg bg-emerald-500/20 border border-emerald-500/40 px-2.5 py-0.5 text-[11px] font-bold text-emerald-300">
                  0% Retenção IRS
                </span>
              </div>
              <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-300">
                <CalendarCheck className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                <span>
                  Registo acumulativo de depósitos/tranches e inserção manual dos juros reais pagos pelo banco (Puter KV)
                </span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 rounded-2xl border border-emerald-500/25 bg-emerald-500/10 px-4 py-2.5 text-xs font-semibold text-emerald-200 shrink-0">
            <Landmark className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>Valores Reais (Sincronizado com Dinheiro Digital)</span>
          </div>
        </div>
      </div>

      {/* ALERTA 2 — LEMBRETE AUTOMÁTICO DE "DIA 1 PENDENTE" (MÊS ATUAL) */}
      {jurosDia1Pending && (
        <div
          role="alert"
          className="rounded-3xl border border-amber-500/50 bg-gradient-to-r from-amber-950/60 via-amber-900/35 to-orange-950/40 p-4 sm:p-5 shadow-xl shadow-amber-500/10 animate-fadeIn"
        >
          <div className="flex items-start gap-3.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-amber-500/20 border border-amber-400/50 text-amber-300 shrink-0">
              <Bell className="w-5 h-5 animate-bounce" />
            </div>
            <div className="flex-1">
              <p className="text-xs sm:text-sm font-bold text-amber-100 leading-relaxed">
                🔔 Lembrete de Dia 1: Ainda não registaste os juros reais deste mês. Verifica a tua conta bancária e insere abaixo os cêntimos exatos que recebeste.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* 2. PAINEL DE KPIs REAIS (APENAS 2 CARTÕES LADO A LADO — SEM ESTIMATIVAS TEÓRICAS) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* CARTÃO 1 — Capital Total Acumulado (€) */}
        <div className="rounded-3xl glass-panel-glow p-5 sm:p-6 border border-cyan-500/30 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <div className="space-y-1">
              <span className="inline-block rounded-md bg-cyan-500/15 border border-cyan-500/30 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-cyan-300">
                Valor Real
              </span>
              <span className="block text-xs sm:text-sm font-bold uppercase tracking-wider text-slate-200">
                Capital Total Acumulado (€)
              </span>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-500/15 border border-cyan-500/35 text-cyan-400 shrink-0">
              <PiggyBank className="w-5 h-5" />
            </div>
          </div>
          <div className="my-3.5">
            <p className="text-3xl sm:text-4xl font-extrabold font-mono-numeric text-white tracking-tight">
              {privacyMode ? '••••' : `${formatEuroNumber(capitalTotal)} €`}
            </p>
          </div>
          <p className="text-xs text-slate-400">
            Soma real de {totalDepositosCount} {totalDepositosCount === 1 ? 'depósito/tranche' : 'depósitos/tranches'} + juros reais registados manualmente
          </p>
        </div>

        {/* CARTÃO 2 — Total de Juros Já Recebidos (€) */}
        <div className="rounded-3xl glass-panel-glow p-5 sm:p-6 border border-emerald-500/35 bg-gradient-to-br from-emerald-950/35 via-[#0c1b29]/95 to-slate-950 flex flex-col justify-between shadow-xl shadow-emerald-500/10">
          <div className="flex items-center justify-between gap-2">
            <div className="space-y-1">
              <span className="inline-block rounded-md bg-emerald-500/15 border border-emerald-500/30 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                Valor Real • 0% Retenção de IRS
              </span>
              <span className="block text-xs sm:text-sm font-bold uppercase tracking-wider text-emerald-200">
                Total de Juros Já Recebidos (€)
              </span>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 shrink-0">
              <Coins className="w-5 h-5" />
            </div>
          </div>
          <div className="my-3.5">
            <p className="text-3xl sm:text-4xl font-black font-mono-numeric text-emerald-400 tracking-tight">
              {privacyMode ? '••••' : `+${formatEuroNumber(totalJurosRecebidos)} €`}
            </p>
          </div>
          <p className="text-xs text-slate-300">
            Soma exata de {totalJurosCount} {totalJurosCount === 1 ? 'juro real introduzido' : 'juros reais introduzidos'} manualmente (sincronizado com Dinheiro Digital)
          </p>
        </div>
      </div>

      {/* ALERTA 1 — AVISO IMEDIATO AO ADICIONAR DEPÓSITO / TRANCHE */}
      {showDepositReminderAlert && (
        <div
          role="status"
          className="rounded-3xl border border-cyan-400/50 bg-gradient-to-r from-cyan-950/65 via-blue-950/45 to-slate-900/90 p-4 sm:p-5 shadow-xl shadow-cyan-500/15 animate-fadeIn"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-cyan-500/20 border border-cyan-400/40 text-cyan-300 shrink-0">
                <Lightbulb className="w-4 h-4" />
              </div>
              <p className="text-xs sm:text-sm font-semibold text-cyan-100 leading-relaxed">
                💡 Depósito registado! Este montante já está a render — lembra-te de consultar a tua conta bancária no próximo dia 1 e inserir manualmente os juros reais recebidos.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowDepositReminderAlert(false)}
              aria-label="Fechar aviso"
              className="rounded-xl border border-cyan-500/30 bg-slate-900/80 p-1.5 text-slate-300 hover:bg-slate-800 hover:text-white transition shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* 3. FORMULÁRIOS LADO A LADO: DEPÓSITOS/TRANCHES + REGISTAR JUROS REAIS RECEBIDOS (BANCO) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* FORMULÁRIO A: "+ ADICIONAR DEPÓSITO / TRANCHE" */}
        <div className="lg:col-span-6 rounded-3xl glass-panel p-5 sm:p-6 border border-cyan-500/25 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2.5 border-b border-slate-800 pb-3.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-cyan-500/15 border border-cyan-500/35 text-cyan-400 shrink-0">
                <Plus className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm sm:text-base font-extrabold text-white">
                  + Adicionar Depósito / Tranche
                </h2>
                <p className="text-[11px] text-slate-400">
                  Acumula ao capital existente sem apagar registos anteriores
                </p>
              </div>
            </div>

            <form onSubmit={handleAddDeposit} className="mt-4 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="text-xs font-semibold text-slate-300">
                    Valor (€) <span className="text-rose-400">*</span>
                  </label>
                  <div className="relative mt-1.5">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-bold text-cyan-400">
                      €
                    </span>
                    <input
                      type="number"
                      step="0.01"
                      min="0.01"
                      value={depositAmount}
                      onChange={(e) => setDepositAmount(e.target.value)}
                      placeholder="Ex: 500.00"
                      className="w-full rounded-2xl bg-slate-900 border border-slate-700 pl-8 pr-4 py-2.5 min-h-[44px] text-sm font-mono-numeric font-bold text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-300">Data / Mês</label>
                  <div className="relative mt-1.5">
                    <Calendar className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                    <input
                      type="date"
                      value={depositDate}
                      onChange={(e) => setDepositDate(e.target.value)}
                      className="w-full rounded-2xl bg-slate-900 border border-slate-700 pl-10 pr-4 py-2.5 min-h-[44px] text-xs text-white focus:border-cyan-400 focus:outline-none"
                      required
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-300">
                  <FileText className="w-3.5 h-3.5 text-slate-400" />
                  Nota / Descrição (Opcional)
                </label>
                <input
                  type="text"
                  value={depositNote}
                  onChange={(e) => setDepositNote(e.target.value)}
                  placeholder='Ex: "Depósito Novembro", "Tranche 1 Dezembro"'
                  className="mt-1.5 w-full rounded-2xl bg-slate-900 border border-slate-700 px-4 py-2.5 min-h-[44px] text-xs sm:text-sm text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
                />
              </div>

              <div className="flex justify-end pt-1">
                <button
                  type="submit"
                  className={`w-full sm:w-auto flex items-center justify-center gap-2 rounded-2xl px-6 py-2.5 min-h-[44px] text-xs font-bold text-white transition active:scale-95 touch-manipulation ${
                    depositSaved
                      ? 'bg-emerald-600'
                      : 'bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 shadow-lg shadow-cyan-500/25'
                  }`}
                >
                  {depositSaved ? (
                    <>
                      <Check className="w-4 h-4" />
                      <span>Depósito Adicionado!</span>
                    </>
                  ) : (
                    <>
                      <Plus className="w-4 h-4" />
                      <span>Adicionar Depósito / Tranche</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>

        {/* FORMULÁRIO B: "💰 REGISTAR JUROS REAIS RECEBIDOS (BANCO)" */}
        <div className="lg:col-span-6 rounded-3xl glass-panel-glow p-5 sm:p-6 border border-emerald-500/40 bg-gradient-to-br from-emerald-950/35 via-[#0b1826]/95 to-slate-950 flex flex-col justify-between shadow-xl shadow-emerald-500/10">
          <div>
            <div className="flex items-center gap-2.5 border-b border-emerald-500/20 pb-3.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 shrink-0">
                <Landmark className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm sm:text-base font-extrabold text-white">
                  💰 Registar Juros Reais Recebidos (Banco)
                </h2>
                <p className="text-[11px] text-emerald-200/80">
                  Introduz o valor exato creditado pelo banco para somar ao capital e ao histórico real
                </p>
              </div>
            </div>

            <form onSubmit={handleAddRealInterest} className="mt-4 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label
                    htmlFor="real-interest-amount"
                    className="text-xs font-semibold text-emerald-200"
                  >
                    Valor Real dos Juros (€) <span className="text-rose-400">*</span>
                  </label>
                  <div className="relative mt-1.5">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-bold text-emerald-400">
                      €
                    </span>
                    <input
                      id="real-interest-amount"
                      type="number"
                      step="0.01"
                      min="0.01"
                      inputMode="decimal"
                      value={realInterestAmount}
                      onChange={(e) => setRealInterestAmount(e.target.value)}
                      placeholder="Ex: 0,18"
                      className="w-full rounded-2xl bg-slate-900 border border-emerald-500/35 pl-8 pr-4 py-2.5 min-h-[44px] text-sm font-mono-numeric font-bold text-white placeholder:text-slate-500 focus:border-emerald-400 focus:outline-none"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="real-interest-date"
                    className="text-xs font-semibold text-emerald-200"
                  >
                    Data do Recebimento
                  </label>
                  <div className="relative mt-1.5">
                    <Calendar className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-emerald-400/80 pointer-events-none" />
                    <input
                      id="real-interest-date"
                      type="date"
                      value={realInterestDate}
                      onChange={(e) => setRealInterestDate(e.target.value)}
                      className="w-full rounded-2xl bg-slate-900 border border-emerald-500/35 pl-10 pr-4 py-2.5 min-h-[44px] text-xs text-white focus:border-emerald-400 focus:outline-none"
                      required
                    />
                  </div>
                </div>
              </div>

              <div>
                <label
                  htmlFor="real-interest-note"
                  className="flex items-center gap-1.5 text-xs font-semibold text-emerald-200"
                >
                  <FileText className="w-3.5 h-3.5 text-emerald-400/80" />
                  Nota (Opcional)
                </label>
                <input
                  id="real-interest-note"
                  type="text"
                  value={realInterestNote}
                  onChange={(e) => setRealInterestNote(e.target.value)}
                  placeholder={`Ex: ${DEFAULT_JUROS_DESCRIPTION}`}
                  className="mt-1.5 w-full rounded-2xl bg-slate-900 border border-emerald-500/35 px-4 py-2.5 min-h-[44px] text-xs sm:text-sm text-white placeholder:text-slate-500 focus:border-emerald-400 focus:outline-none"
                />
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-1">
                {realInterestSavedAmount !== null ? (
                  <span className="text-xs font-bold text-emerald-300 flex items-center gap-1.5 animate-fadeIn">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>
                      +{formatEuroNumber(realInterestSavedAmount)} € somado ao capital, histórico e Dinheiro Digital!
                    </span>
                  </span>
                ) : (
                  <span className="text-[11px] text-slate-400">
                    Soma também ao cartão Dinheiro Digital na Visão Geral
                  </span>
                )}

                <button
                  type="submit"
                  className={`w-full sm:w-auto flex items-center justify-center gap-2 rounded-2xl px-6 py-2.5 min-h-[44px] text-xs font-extrabold transition active:scale-95 touch-manipulation ${
                    realInterestSavedAmount !== null
                      ? 'bg-emerald-500 text-slate-950 shadow-lg shadow-emerald-500/25'
                      : 'bg-gradient-to-r from-emerald-500 to-teal-500 text-slate-950 hover:from-emerald-400 hover:to-teal-400 shadow-lg shadow-emerald-500/25'
                  }`}
                >
                  <Check className="w-4 h-4" />
                  <span>✓ Adicionar Juros Reais ao Saldo</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>

      {/* 4. MINI-SIMULADOR PARALELO (TESTE SEM ALTERAR SALDO REAL - INTACTO) */}
      <div className="rounded-3xl glass-panel p-5 sm:p-6 border border-violet-500/35 bg-gradient-to-br from-violet-950/25 via-slate-900/90 to-[#0a1220]">
          <div>
            <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-3.5">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-500/20 border border-violet-500/40 text-violet-300 shrink-0">
                  <FlaskConical className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-sm font-extrabold text-white">
                    🧪 Simulador Paralelo (Teste sem alterar saldo real)
                  </h2>
                  <p className="text-[11px] text-slate-400">
                    Simulação instantânea ({TAXA_JUROS_LABEL} TANB • 0% IRS) — não altera o histórico nem o Puter KV
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-1 lg:grid-cols-12 gap-4 items-end">
              <div className="lg:col-span-5">
                <label
                  htmlFor="sim-add-input"
                  className="text-xs font-semibold text-violet-200"
                >
                  Quanto queres simular adicionar? (€)
                </label>
                <div className="mt-1.5 flex items-center gap-2">
                  <div className="relative flex-1">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-bold text-violet-400">
                      €
                    </span>
                    <input
                      id="sim-add-input"
                      type="number"
                      step="0.01"
                      min="0"
                      value={simAddAmount}
                      onChange={(e) => setSimAddAmount(e.target.value)}
                      placeholder="Ex: 300"
                      className="w-full rounded-2xl bg-slate-950 border border-violet-500/40 pl-8 pr-4 py-2.5 min-h-[44px] text-sm font-mono-numeric font-bold text-white placeholder:text-slate-600 focus:border-violet-400 focus:outline-none"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => setSimAddAmount('')}
                    className="flex items-center gap-1.5 rounded-2xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 min-h-[44px] text-xs font-semibold text-slate-300 hover:bg-slate-800 hover:text-white transition active:scale-95 touch-manipulation shrink-0"
                    title="Repor simulação a zero"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Limpar Simulação</span>
                  </button>
                </div>
              </div>

              <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div className="flex flex-col justify-between rounded-2xl bg-slate-950/70 border border-slate-800 px-4 py-2.5">
                  <span className="text-[11px] text-slate-400">Capital Simulado</span>
                  <span className="mt-1 text-sm font-extrabold font-mono-numeric text-white">
                    {privacyMode ? '••••' : `${formatEuroNumber(simCapital)} €`}
                  </span>
                </div>

                <div
                  className="flex flex-col justify-between rounded-2xl bg-violet-950/35 border border-violet-500/35 px-4 py-2.5"
                  title={`Saldo previsto após juros (${TAXA_JUROS_LABEL} TANB): ${formatEuroNumber(simSaldoAposJuros)} €`}
                >
                  <span className="text-[11px] text-violet-200 font-semibold">
                    Novo Juro Mensal Simulado (Dia 1)
                  </span>
                  <span className="mt-1 text-base font-black font-mono-numeric text-violet-300">
                    {privacyMode ? '••••' : `+${formatEuroNumber(simNovoJuroDia1)} €`}
                  </span>
                  <span className="mt-0.5 text-[10px] text-violet-200/75 font-mono-numeric">
                    {privacyMode
                      ? 'Saldo após juros: ••••'
                      : `Saldo após juros: ${formatEuroNumber(simSaldoAposJuros)} €`}
                  </span>
                </div>

                <div className="flex flex-col justify-between rounded-2xl bg-emerald-950/35 border border-emerald-500/35 px-4 py-2.5">
                  <span className="text-[11px] text-emerald-200 font-semibold">
                    Ganho Extra Mensal
                  </span>
                  <span className="mt-1 text-sm font-black font-mono-numeric text-emerald-400">
                    {privacyMode ? '••••' : `+${formatEuroNumber(simGanhoExtraMensal)} €/mês`}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

      {/* HISTÓRICO EDITÁVEL DE MOVIMENTOS DA CONTA */}
      <div className="rounded-3xl glass-panel overflow-hidden border border-slate-800">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-5 py-4 border-b border-slate-800 bg-slate-900/50">
          <div>
            <h2 className="text-base font-bold text-white">
              Histórico Editável de Movimentos da Conta
            </h2>
            <p className="text-xs text-slate-400">
              Depósitos, tranches e juros reais sincronizados no Puter KV (os Juros Reais atualizam automaticamente o Dinheiro Digital)
            </p>
          </div>
          <span className="self-start sm:self-auto rounded-xl bg-slate-800 border border-slate-700 px-3 py-1 text-xs font-bold text-slate-200 font-mono-numeric">
            {sortedMovimentos.length} {sortedMovimentos.length === 1 ? 'movimento' : 'movimentos'}
          </span>
        </div>

        {sortedMovimentos.length === 0 ? (
          <div className="p-10 text-center text-slate-400">
            <Sparkles className="w-8 h-8 text-emerald-400/60 mx-auto mb-2" />
            <p className="text-sm font-semibold text-slate-300">
              Ainda não registaste depósitos ou tranches nesta conta.
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Usa os formulários acima para adicionar um depósito ou registar os juros reais recebidos no banco.
            </p>
          </div>
        ) : (
          <>
            {/* Mobile Cards (< md) */}
            <div className="md:hidden divide-y divide-slate-800/70">
              {sortedMovimentos.map((mov) => {
                const isJuro = mov.type === 'juro_dia_1';
                return (
                  <div key={mov.id} className="p-4 space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2.5">
                        <div
                          className={`flex h-9 w-9 items-center justify-center rounded-xl shrink-0 ${
                            isJuro
                              ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/35'
                              : 'bg-cyan-500/15 text-cyan-400 border border-cyan-500/35'
                          }`}
                        >
                          {isJuro ? <Sparkles className="w-4 h-4" /> : <ArrowUpRight className="w-4 h-4" />}
                        </div>
                        <div>
                          <p className="text-sm font-bold text-white">{mov.description}</p>
                          <div className="flex items-center gap-2 mt-0.5 text-[11px] text-slate-400 font-mono-numeric">
                            <span>{mov.date}</span>
                            <span
                              className={`rounded-md border px-2 py-0.5 text-[10px] font-bold ${
                                isJuro
                                  ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35'
                                  : 'bg-cyan-500/15 text-cyan-300 border-cyan-500/35'
                              }`}
                            >
                              {isJuro ? 'Juro Real Recebido' : 'Depósito'}
                            </span>
                          </div>
                        </div>
                      </div>

                      <p
                        className={`text-base font-extrabold font-mono-numeric shrink-0 ${
                          isJuro ? 'text-emerald-400' : 'text-white'
                        }`}
                      >
                        +{privacyMode ? '••••' : `${formatEuroNumber(mov.amount)} €`}
                      </p>
                    </div>

                    <div className="flex items-center justify-end gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => openEditModal(mov)}
                        className="flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800/80 px-3 py-1.5 min-h-[38px] text-xs font-semibold text-slate-200 hover:bg-slate-700 touch-manipulation"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                        <span>Editar</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (confirm(`Pretende apagar o movimento "${mov.description}"?`)) {
                            deleteJurosMovimento(mov.id);
                          }
                        }}
                        className="flex items-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-950/30 px-3 py-1.5 min-h-[38px] text-xs font-semibold text-rose-300 hover:bg-rose-900/40 touch-manipulation"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Apagar</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Desktop Table (>= md) */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-300">
                <thead className="bg-slate-900/80 border-b border-slate-800 text-[11px] uppercase tracking-wider text-slate-400">
                  <tr>
                    <th className="px-5 py-3.5 font-bold">Data</th>
                    <th className="px-5 py-3.5 font-bold">Descrição</th>
                    <th className="px-5 py-3.5 font-bold">Tipo</th>
                    <th className="px-5 py-3.5 font-bold text-right">Valor (€)</th>
                    <th className="px-5 py-3.5 font-bold text-center">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {sortedMovimentos.map((mov) => {
                    const isJuro = mov.type === 'juro_dia_1';
                    return (
                      <tr key={mov.id} className="hover:bg-slate-800/40 transition group">
                        <td className="whitespace-nowrap px-5 py-3.5 font-mono-numeric text-slate-400">
                          {mov.date}
                        </td>
                        <td className="px-5 py-3.5 font-bold text-white">
                          <div className="flex items-center gap-2">
                            {isJuro ? (
                              <Sparkles className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                            ) : (
                              <ArrowUpRight className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                            )}
                            <span>{mov.description}</span>
                          </div>
                        </td>
                        <td className="whitespace-nowrap px-5 py-3.5">
                          <span
                            className={`inline-block rounded-lg border px-2.5 py-1 text-[10px] font-bold ${
                              isJuro
                                ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
                                : 'bg-cyan-500/15 text-cyan-300 border-cyan-500/40'
                            }`}
                          >
                            {isJuro ? 'Juro Real Recebido' : 'Depósito'}
                          </span>
                        </td>
                        <td className="whitespace-nowrap px-5 py-3.5 text-right font-mono-numeric font-extrabold text-sm">
                          <span className={isJuro ? 'text-emerald-400' : 'text-white'}>
                            +{privacyMode ? '••••' : `${formatEuroNumber(mov.amount)} €`}
                          </span>
                        </td>
                        <td className="whitespace-nowrap px-5 py-3.5 text-center">
                          <div className="flex items-center justify-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openEditModal(mov)}
                              className="inline-flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-800/70 px-2.5 py-1.5 text-[11px] font-semibold text-slate-200 hover:bg-slate-700 hover:text-white transition touch-manipulation"
                              title="Editar"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                              <span>Editar</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                if (confirm(`Pretende apagar o movimento "${mov.description}"?`)) {
                                  deleteJurosMovimento(mov.id);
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
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      {/* EDIT MOVEMENT MODAL */}
      {editingMov && (
        <div className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/80 p-4 backdrop-blur-md animate-fadeIn">
          <div className="w-full max-w-md rounded-3xl border border-cyan-500/30 bg-[#0c1427] p-5 sm:p-6 shadow-2xl text-slate-100">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3.5">
              <h3 className="text-base font-bold text-white">Editar Movimento da Conta</h3>
              <button
                type="button"
                onClick={() => setEditingMov(null)}
                className="rounded-xl p-2 text-slate-400 hover:bg-slate-800 hover:text-white transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="mt-4 space-y-4">
              <div>
                <label className="text-xs font-medium text-slate-400">Tipo de Movimento</label>
                <div className="mt-1.5 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setEditType('deposito')}
                    className={`rounded-xl py-2.5 min-h-[42px] text-xs font-bold border transition ${
                      editType === 'deposito'
                        ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/50'
                        : 'bg-slate-900 text-slate-400 border-slate-800'
                    }`}
                  >
                    Depósito
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditType('juro_dia_1')}
                    className={`rounded-xl py-2.5 min-h-[42px] text-xs font-bold border transition ${
                      editType === 'juro_dia_1'
                        ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50'
                        : 'bg-slate-900 text-slate-400 border-slate-800'
                    }`}
                  >
                    Juro Real Recebido
                  </button>
                </div>
              </div>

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
                <label className="text-xs font-medium text-slate-400">Descrição</label>
                <input
                  type="text"
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                  className="mt-1.5 w-full rounded-2xl bg-slate-900 border border-slate-700 px-3.5 py-2.5 min-h-[44px] text-xs text-white focus:border-cyan-400 focus:outline-none"
                  required
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingMov(null)}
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

export const JurosAccountManager = memo(JurosAccountManagerComponent);
