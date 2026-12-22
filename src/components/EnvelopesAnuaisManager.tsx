import React, { useState, useMemo, memo } from 'react';
import {
  Shield,
  ShieldCheck,
  Plus,
  Check,
  Edit2,
  Trash2,
  X,
  RefreshCw,
  Coins,
  Lock,
  Sparkles,
  CheckCircle2,
} from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import { EnvelopeAnual } from '../types/finance';

const round2 = (value: number): number => Math.round((value + Number.EPSILON) * 100) / 100;

const parseEuroInput = (raw: string): number => {
  const normalized = raw.replace(/\s/g, '').replace(',', '.');
  const parsed = parseFloat(normalized);
  return Number.isFinite(parsed) && parsed >= 0 ? round2(parsed) : 0;
};

const formatEuro = (val: number): string => {
  return new Intl.NumberFormat('pt-PT', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(val || 0);
};

export const EnvelopesAnuaisManagerComponent: React.FC = () => {
  const {
    envelopesAnuaisDados,
    addEnvelopeAnual,
    updateEnvelopeAnual,
    deleteEnvelopeAnual,
    alocarValorEnvelopeAnual,
    pagarRenovarEnvelopeAnual,
    privacyMode,
  } = useFinance();

  const envelopes = envelopesAnuaisDados.envelopes;

  // Create / Edit modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingEnv, setEditingEnv] = useState<EnvelopeAnual | null>(null);
  const [formName, setFormName] = useState('');
  const [formAnnual, setFormAnnual] = useState('');
  const [formReserve, setFormReserve] = useState('');
  const [formAccumulated, setFormAccumulated] = useState('0.00');
  const [formNotes, setFormNotes] = useState('');

  // Per-card allocation inputs
  const [allocInputs, setAllocInputs] = useState<Record<string, string>>({});
  const [renewFeedbackId, setRenewFeedbackId] = useState<string | null>(null);
  const [allocFeedbackId, setAllocFeedbackId] = useState<string | null>(null);

  // Totals across all annual envelopes (strictly in Euros €)
  const summary = useMemo(() => {
    let totalAcumulado = 0;
    let totalPlanosAnuais = 0;
    let totalReservasExtra = 0;
    let totalBlindar = 0;
    let cobertosAnual = 0;
    let totalmenteBlindados = 0;

    for (const env of envelopes) {
      const annual = round2(env.annualPlanAmount || 0);
      const extra = round2(env.safetyReserveAmount || 0);
      const accum = round2(env.accumulatedAmount || 0);
      const blindar = round2(annual + extra);

      totalAcumulado = round2(totalAcumulado + accum);
      totalPlanosAnuais = round2(totalPlanosAnuais + annual);
      totalReservasExtra = round2(totalReservasExtra + extra);
      totalBlindar = round2(totalBlindar + blindar);

      if (annual > 0 && accum >= annual) cobertosAnual += 1;
      if (blindar > 0 && accum >= blindar) totalmenteBlindados += 1;
    }

    const totalEmFalta = Math.max(0, round2(totalBlindar - totalAcumulado));

    return {
      totalAcumulado,
      totalPlanosAnuais,
      totalReservasExtra,
      totalBlindar,
      totalEmFalta,
      cobertosAnual,
      totalmenteBlindados,
    };
  }, [envelopes]);

  const masked = (val: string) => (privacyMode ? '•••••' : val);

  const openCreateModal = () => {
    setEditingEnv(null);
    setFormName('');
    setFormAnnual('120.00');
    setFormReserve('40.00');
    setFormAccumulated('0.00');
    setFormNotes('');
    setModalOpen(true);
  };

  const openEditModal = (env: EnvelopeAnual) => {
    setEditingEnv(env);
    setFormName(env.name);
    setFormAnnual(env.annualPlanAmount.toFixed(2));
    setFormReserve(env.safetyReserveAmount.toFixed(2));
    setFormAccumulated(env.accumulatedAmount.toFixed(2));
    setFormNotes(env.notes || '');
    setModalOpen(true);
  };

  const handleSaveEnvelope = async (e: React.FormEvent) => {
    e.preventDefault();
    const annual = parseEuroInput(formAnnual);
    const reserve = parseEuroInput(formReserve);
    const accumulated = parseEuroInput(formAccumulated);
    if (!formName.trim() || annual <= 0) return;

    if (editingEnv) {
      await updateEnvelopeAnual({
        ...editingEnv,
        name: formName.trim(),
        annualPlanAmount: annual,
        safetyReserveAmount: reserve,
        accumulatedAmount: accumulated,
        notes: formNotes.trim() || undefined,
      });
    } else {
      await addEnvelopeAnual({
        name: formName.trim(),
        annualPlanAmount: annual,
        safetyReserveAmount: reserve,
        initialAccumulated: accumulated,
        notes: formNotes.trim() || undefined,
      });
    }

    setModalOpen(false);
    setEditingEnv(null);
  };

  const handleAllocate = async (id: string, customAmount?: number) => {
    const amount = customAmount !== undefined ? round2(customAmount) : parseEuroInput(allocInputs[id] || '');
    if (amount <= 0) return;
    await alocarValorEnvelopeAnual(id, amount);
    if (customAmount === undefined) {
      setAllocInputs((prev) => ({ ...prev, [id]: '' }));
    }
    setAllocFeedbackId(id);
    setTimeout(() => setAllocFeedbackId((curr) => (curr === id ? null : curr)), 1800);
  };

  const handleRenewAnnual = async (id: string) => {
    await pagarRenovarEnvelopeAnual(id);
    setRenewFeedbackId(id);
    setTimeout(() => setRenewFeedbackId((curr) => (curr === id ? null : curr)), 3000);
  };

  const modalTotalBlindar = round2(parseEuroInput(formAnnual) + parseEuroInput(formReserve));

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* HEADER */}
      <div className="rounded-3xl glass-panel-glow p-5 sm:p-6 border border-cyan-500/30 bg-gradient-to-r from-[#091523]/95 via-[#0b1b2b]/95 to-[#09121e]/95 shadow-2xl">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500/20 to-cyan-500/20 border border-cyan-500/40 text-cyan-300 shrink-0 shadow-lg shadow-cyan-500/15">
              <Shield className="w-6 h-6" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-lg sm:text-xl font-black text-white tracking-tight">
                  🛡️ Envelopes Anuais
                </h1>
                <span className="rounded-lg bg-cyan-500/15 border border-cyan-500/35 px-2.5 py-0.5 text-[11px] font-bold text-cyan-300">
                  Duplo Bolso • Apenas Euros (€)
                </span>
              </div>
              <p className="mt-1 text-xs sm:text-sm text-slate-300 leading-relaxed max-w-2xl">
                Blinda cada subscrição anual com dois bolsos: o valor base do plano anual mais uma
                reserva de segurança extra. Ao renovar a anuidade, apenas o custo do plano é descontado
                e a reserva extra mantém-se protegida para o ciclo seguinte.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={openCreateModal}
            className="flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-cyan-500 to-blue-600 px-5 py-3 min-h-[44px] text-xs font-bold text-white shadow-lg shadow-cyan-500/25 hover:from-cyan-400 hover:to-blue-500 transition active:scale-95 shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>+ Novo Envelope Anual</span>
          </button>
        </div>
      </div>

      {/* SUMMARY METRICS (STRICTLY IN EUROS € — ZERO PERCENTAGES) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-3xl glass-panel p-4 sm:p-5 border border-cyan-500/25">
          <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-slate-400">
            <span>Acumulado nos Envelopes</span>
            <Coins className="w-4 h-4 text-cyan-400" />
          </div>
          <p className="mt-2.5 text-2xl font-black font-mono-numeric text-white">
            {masked(`${formatEuro(summary.totalAcumulado)} €`)}
          </p>
          <p className="mt-1 text-[11px] text-slate-400">
            {envelopes.length} {envelopes.length === 1 ? 'envelope ativo' : 'envelopes ativos'}
          </p>
        </div>

        <div className="rounded-3xl glass-panel p-4 sm:p-5 border border-blue-500/25">
          <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-slate-400">
            <span>Total a Blindar</span>
            <Lock className="w-4 h-4 text-blue-400" />
          </div>
          <p className="mt-2.5 text-2xl font-black font-mono-numeric text-white">
            {masked(`${formatEuro(summary.totalBlindar)} €`)}
          </p>
          <p className="mt-1 text-[11px] text-slate-400">
            Planos ({formatEuro(summary.totalPlanosAnuais)} €) + Reservas ({formatEuro(summary.totalReservasExtra)} €)
          </p>
        </div>

        <div className="rounded-3xl glass-panel p-4 sm:p-5 border border-amber-500/25">
          <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-slate-400">
            <span>Em Falta Global</span>
            <Sparkles className="w-4 h-4 text-amber-400" />
          </div>
          <p className="mt-2.5 text-2xl font-black font-mono-numeric text-amber-300">
            {masked(`${formatEuro(summary.totalEmFalta)} €`)}
          </p>
          <p className="mt-1 text-[11px] text-slate-400">
            Para blindar todos os envelopes
          </p>
        </div>

        <div className="rounded-3xl glass-panel p-4 sm:p-5 border border-emerald-500/25">
          <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-slate-400">
            <span>Estado de Proteção</span>
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
          </div>
          <p className="mt-2.5 text-2xl font-black font-mono-numeric text-emerald-400">
            {summary.totalmenteBlindados} / {envelopes.length}
          </p>
          <p className="mt-1 text-[11px] text-slate-400">
            {summary.cobertosAnual} com Plano Anual já coberto
          </p>
        </div>
      </div>

      {/* ENVELOPE CARDS GRID */}
      {envelopes.length === 0 ? (
        <div className="rounded-3xl glass-panel border border-slate-800 p-8 sm:p-10 text-center space-y-4">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-cyan-500/15 border border-cyan-500/30 text-cyan-300">
            <Shield className="w-7 h-7" />
          </div>
          <div className="max-w-md mx-auto space-y-1.5">
            <h3 className="text-base font-bold text-white">
              Ainda não criaste nenhum Envelope Anual
            </h3>
            <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
              Cria um envelope para cada subscrição anual (ex: iCloud, Domínios, Software, Hosting)
              com o valor do plano anual e uma reserva extra de segurança.
            </p>
          </div>
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-cyan-500 to-blue-600 px-5 py-2.5 min-h-[44px] text-xs font-bold text-white shadow-lg shadow-cyan-500/20 hover:from-cyan-400 hover:to-blue-500 transition active:scale-95"
          >
            <Plus className="w-4 h-4" />
            <span>+ Novo Envelope Anual</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {envelopes.map((env) => {
            const annual = round2(env.annualPlanAmount || 0);
            const extra = round2(env.safetyReserveAmount || 0);
            const accum = round2(env.accumulatedAmount || 0);
            const totalBlindar = round2(annual + extra);

            // 3 Exact Phases (ONLY in Euros €)
            const isPhase1 = accum < annual;
            const isPhase2 = accum >= annual && accum < totalBlindar;
            const isPhase3 = accum >= totalBlindar;

            const faltaAnual = Math.max(0, round2(annual - accum));
            const faltaReserva = Math.max(0, round2(totalBlindar - accum));
            const excedente = Math.max(0, round2(accum - totalBlindar));
            const canRenew = annual > 0 && accum >= annual;

            // Internal visual bar segment ratios (used only for CSS widths, never printed)
            const annualFillWidth =
              annual > 0 ? Math.min(100, Math.max(0, (Math.min(accum, annual) / annual) * 100)) : 0;
            const extraAccum = Math.max(0, round2(accum - annual));
            const extraFillWidth =
              extra > 0 ? Math.min(100, Math.max(0, (Math.min(extraAccum, extra) / extra) * 100)) : 100;

            return (
              <div
                key={env.id}
                className={`rounded-3xl border p-5 sm:p-6 shadow-xl space-y-4 transition-colors ${
                  isPhase3
                    ? 'glass-panel-glow border-emerald-500/45 bg-gradient-to-br from-emerald-950/35 via-slate-950 to-cyan-950/25'
                    : isPhase2
                      ? 'glass-panel-glow border-cyan-500/40 bg-gradient-to-br from-cyan-950/30 via-slate-950 to-slate-900'
                      : 'glass-panel border-slate-800 bg-slate-950/85'
                }`}
              >
                {/* Card Header */}
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base sm:text-lg font-extrabold text-white truncate">
                        {env.name}
                      </h3>
                      {(env.renewalsCount || 0) > 0 && (
                        <span className="inline-flex items-center gap-1 rounded-lg bg-blue-500/15 border border-blue-500/30 px-2 py-0.5 text-[10px] font-bold text-blue-300">
                          <RefreshCw className="w-3 h-3" />
                          {env.renewalsCount}{' '}
                          {env.renewalsCount === 1 ? 'renovação' : 'renovações'}
                        </span>
                      )}
                    </div>
                    {env.notes && (
                      <p className="text-xs text-slate-400 truncate">{env.notes}</p>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEditModal(env)}
                      className="rounded-xl border border-slate-800 bg-slate-900/90 p-2 min-h-[38px] min-w-[38px] flex items-center justify-center text-slate-400 hover:border-cyan-500/40 hover:text-cyan-300 transition"
                      title="Editar Envelope"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteEnvelopeAnual(env.id)}
                      className="rounded-xl border border-slate-800 bg-slate-900/90 p-2 min-h-[38px] min-w-[38px] flex items-center justify-center text-slate-400 hover:border-rose-500/40 hover:text-rose-300 transition"
                      title="Eliminar Envelope"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Double Pocket Euro Breakdown */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-3">
                    <span className="block text-[10px] font-bold uppercase text-slate-400">
                      Acumulado
                    </span>
                    <span className="mt-1 block text-sm sm:text-base font-black font-mono-numeric text-white">
                      {masked(`${formatEuro(accum)} €`)}
                    </span>
                  </div>
                  <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-3">
                    <span className="block text-[10px] font-bold uppercase text-slate-400">
                      Plano Anual
                    </span>
                    <span className="mt-1 block text-sm sm:text-base font-bold font-mono-numeric text-cyan-300">
                      {masked(`${formatEuro(annual)} €`)}
                    </span>
                  </div>
                  <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-3">
                    <span className="block text-[10px] font-bold uppercase text-slate-400">
                      Reserva Extra
                    </span>
                    <span className="mt-1 block text-sm sm:text-base font-bold font-mono-numeric text-indigo-300">
                      {masked(`${formatEuro(extra)} €`)}
                    </span>
                  </div>
                  <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-3">
                    <span className="block text-[10px] font-bold uppercase text-slate-400">
                      Total a Blindar
                    </span>
                    <span className="mt-1 block text-sm sm:text-base font-black font-mono-numeric text-emerald-300">
                      {masked(`${formatEuro(totalBlindar)} €`)}
                    </span>
                  </div>
                </div>

                {/* Dual-Pocket Visual Bar (Strictly Euros € — Zero %) */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-[11px] font-semibold text-slate-300">
                    <span>Bolso 1: Plano Anual ({masked(`${formatEuro(Math.min(accum, annual))} € / ${formatEuro(annual)} €`)})</span>
                    {extra > 0 && (
                      <span>Bolso 2: Reserva Extra ({masked(`${formatEuro(Math.min(extraAccum, extra))} € / ${formatEuro(extra)} €`)})</span>
                    )}
                  </div>
                  <div className="grid grid-cols-12 gap-1.5 h-4">
                    {/* Pocket 1 bar */}
                    <div
                      className={`${
                        extra > 0 ? 'col-span-8' : 'col-span-12'
                      } relative h-full overflow-hidden rounded-full bg-slate-900 border border-slate-800`}
                    >
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          accum >= annual
                            ? 'bg-gradient-to-r from-emerald-500 to-cyan-400'
                            : 'bg-gradient-to-r from-cyan-500 to-blue-600'
                        }`}
                        style={{ width: `${annualFillWidth}%` }}
                      />
                    </div>
                    {/* Pocket 2 bar */}
                    {extra > 0 && (
                      <div className="col-span-4 relative h-full overflow-hidden rounded-full bg-slate-900 border border-slate-800">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${
                            isPhase3
                              ? 'bg-gradient-to-r from-emerald-400 to-teal-300'
                              : 'bg-gradient-to-r from-indigo-500 to-purple-500'
                          }`}
                          style={{ width: `${extraFillWidth}%` }}
                        />
                      </div>
                    )}
                  </div>
                </div>

                {/* 3 EXACT VISUAL STATES (ONLY IN €) */}
                <div
                  className={`rounded-2xl border px-4 py-3 text-xs sm:text-sm font-bold leading-snug ${
                    isPhase3
                      ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-100'
                      : isPhase2
                        ? 'border-cyan-500/40 bg-cyan-500/15 text-cyan-100'
                        : 'border-amber-500/35 bg-amber-500/10 text-amber-100'
                  }`}
                >
                  {isPhase1 && (
                    <p>
                      Faltam{' '}
                      <span className="font-mono-numeric text-amber-300">
                        {masked(`${formatEuro(faltaAnual)} €`)}
                      </span>{' '}
                      para garantir o Plano Anual (+{' '}
                      <span className="font-mono-numeric text-slate-200">
                        {masked(`${formatEuro(extra)} €`)}
                      </span>{' '}
                      de reserva extra depois).
                    </p>
                  )}
                  {isPhase2 && (
                    <p>
                      ✅ Plano Anual coberto! Faltam{' '}
                      <span className="font-mono-numeric text-cyan-300">
                        {masked(`${formatEuro(faltaReserva)} €`)}
                      </span>{' '}
                      para completar a reserva de segurança.
                    </p>
                  )}
                  {isPhase3 && (
                    <p>
                      🛡️ Totalmente Blindado (Plano Anual + Reserva prontos)
                      {excedente > 0
                        ? ` (+ ${masked(`${formatEuro(excedente)} €`)} extra acima do alvo).`
                        : '.'}
                    </p>
                  )}
                </div>

                {/* + Alocar Valor Controls */}
                <div className="space-y-2.5 pt-1 border-t border-slate-800/80">
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="relative flex-1 min-w-[140px]">
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        inputMode="decimal"
                        value={allocInputs[env.id] || ''}
                        onChange={(e) =>
                          setAllocInputs((prev) => ({ ...prev, [env.id]: e.target.value }))
                        }
                        placeholder="Valor a alocar (€)"
                        className="w-full rounded-xl border border-slate-700 bg-slate-900/90 px-3.5 py-2.5 pr-8 min-h-[42px] text-xs sm:text-sm font-bold font-mono-numeric text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
                      />
                      <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">
                        €
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleAllocate(env.id)}
                      className={`flex items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 min-h-[42px] text-xs font-bold transition active:scale-95 ${
                        allocFeedbackId === env.id
                          ? 'bg-emerald-500 text-slate-950'
                          : 'bg-cyan-500/20 border border-cyan-500/40 text-cyan-200 hover:bg-cyan-500/30'
                      }`}
                    >
                      {allocFeedbackId === env.id ? (
                        <>
                          <Check className="w-4 h-4" />
                          <span>Alocado!</span>
                        </>
                      ) : (
                        <>
                          <Plus className="w-4 h-4" />
                          <span>+ Alocar Valor</span>
                        </>
                      )}
                    </button>
                  </div>

                  {/* Quick reinforcement chips */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {[10, 20, 40, 50].map((val) => (
                        <button
                          key={val}
                          type="button"
                          onClick={() => handleAllocate(env.id, val)}
                          className="rounded-lg border border-slate-800 bg-slate-900/80 px-2.5 py-1 text-[11px] font-bold font-mono-numeric text-slate-300 hover:border-cyan-500/40 hover:text-cyan-300 transition active:scale-95"
                        >
                          +{val} €
                        </button>
                      ))}
                    </div>

                    {/* ✓ Pagar / Renovar Anuidade */}
                    <button
                      type="button"
                      disabled={!canRenew}
                      onClick={() => handleRenewAnnual(env.id)}
                      className={`flex items-center justify-center gap-1.5 rounded-xl px-3.5 py-2 min-h-[40px] text-xs font-bold transition active:scale-95 ${
                        renewFeedbackId === env.id
                          ? 'bg-emerald-500 text-slate-950 shadow-lg shadow-emerald-500/20'
                          : canRenew
                            ? 'bg-gradient-to-r from-emerald-500 to-teal-600 text-slate-950 shadow-md shadow-emerald-500/20 hover:from-emerald-400 hover:to-teal-500'
                            : 'bg-slate-900 border border-slate-800 text-slate-500 cursor-not-allowed'
                      }`}
                      title={
                        canRenew
                          ? `Desconta ${formatEuro(annual)} € do plano anual e mantém a reserva de segurança intacta`
                          : `Acumula pelo menos ${formatEuro(annual)} € para pagar a anuidade`
                      }
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>
                        {renewFeedbackId === env.id
                          ? 'Anuidade Renovada!'
                          : '✓ Pagar / Renovar Anuidade'}
                      </span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* CREATE / EDIT ENVELOPE MODAL */}
      {modalOpen && (
        <div className="fixed inset-0 z-[10000] flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4">
          <div className="w-full max-w-lg rounded-3xl border border-cyan-500/30 bg-[#0b1324] p-5 sm:p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-cyan-500/15 border border-cyan-500/35 text-cyan-300">
                  <Shield className="w-4 h-4" />
                </div>
                <h3 className="text-base font-extrabold text-white">
                  {editingEnv ? 'Editar Envelope Anual' : '+ Novo Envelope Anual'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEnvelope} className="space-y-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-200">
                  Nome da Subscrição / Serviço
                </label>
                <input
                  type="text"
                  required
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  placeholder="Ex: iCloud+ 2TB, Domínio .pt, Figma Pro"
                  className="w-full rounded-2xl border border-slate-700 bg-slate-900 px-4 py-3 text-sm font-semibold text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-slate-200">
                    Valor do Plano Anual (€)
                  </label>
                  <div className="relative">
                    <input
                      type="number"
                      step="0.01"
                      min="0.01"
                      required
                      value={formAnnual}
                      onChange={(e) => setFormAnnual(e.target.value)}
                      placeholder="120,00"
                      className="w-full rounded-2xl border border-slate-700 bg-slate-900 px-4 py-3 pr-8 text-sm font-bold font-mono-numeric text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
                    />
                    <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">
                      €
                    </span>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-slate-200">
                    Reserva de Segurança Extra (€)
                  </label>
                  <div className="relative">
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={formReserve}
                      onChange={(e) => setFormReserve(e.target.value)}
                      placeholder="40,00"
                      className="w-full rounded-2xl border border-slate-700 bg-slate-900 px-4 py-3 pr-8 text-sm font-bold font-mono-numeric text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
                    />
                    <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">
                      €
                    </span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-slate-200">
                    {editingEnv ? 'Acumulado Atual (€)' : 'Valor Inicial Já Reservado (€)'}
                  </label>
                  <div className="relative">
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={formAccumulated}
                      onChange={(e) => setFormAccumulated(e.target.value)}
                      placeholder="0,00"
                      className="w-full rounded-2xl border border-slate-700 bg-slate-900 px-4 py-3 pr-8 text-sm font-bold font-mono-numeric text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
                    />
                    <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">
                      €
                    </span>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-slate-200">
                    Total a Blindar (Calculado)
                  </label>
                  <div className="rounded-2xl border border-emerald-500/30 bg-emerald-950/25 px-4 py-3 text-sm font-black font-mono-numeric text-emerald-300">
                    {formatEuro(modalTotalBlindar)} €
                  </div>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-200">
                  Notas (Opcional)
                </label>
                <input
                  type="text"
                  value={formNotes}
                  onChange={(e) => setFormNotes(e.target.value)}
                  placeholder="Ex: Renova em Novembro no cartão virtual"
                  className="w-full rounded-2xl border border-slate-700 bg-slate-900 px-4 py-2.5 text-xs text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-2xl border border-slate-700 bg-slate-900 px-4 py-2.5 min-h-[42px] text-xs font-bold text-slate-300 hover:text-white transition"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="rounded-2xl bg-gradient-to-r from-cyan-500 to-blue-600 px-5 py-2.5 min-h-[42px] text-xs font-bold text-white shadow-lg shadow-cyan-500/20 hover:from-cyan-400 hover:to-blue-500 transition active:scale-95"
                >
                  {editingEnv ? 'Guardar Alterações' : 'Criar Envelope Anual'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export const EnvelopesAnuaisManager = memo(EnvelopesAnuaisManagerComponent);
