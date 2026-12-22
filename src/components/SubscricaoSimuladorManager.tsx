import React, { useState, useMemo, memo } from 'react';
import {
  Timer,
  Wallet,
  ShieldCheck,
  CalendarClock,
  Scale,
  AlertTriangle,
  AlertOctagon,
  Lightbulb,
  CheckCircle2,
  RotateCcw,
  Sparkles,
  ChevronDown,
  ChevronUp,
  Coins,
  Clock,
  Briefcase,
} from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import { Transaction } from '../types/finance';

const round2 = (value: number): number => Math.round((value + Number.EPSILON) * 100) / 100;

const parseAmount = (raw: string): number => {
  const normalized = raw.replace(/\s/g, '').replace(',', '.');
  const parsed = parseFloat(normalized);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
};

const formatEuro = (val: number): string => {
  return new Intl.NumberFormat('pt-PT', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(val || 0);
};

const getMonthlyEquivalent = (tx: Transaction): number => {
  if (tx.frequency === 'yearly') return round2(tx.amount / 12);
  if (tx.frequency === 'quarterly') return round2(tx.amount / 3);
  if (tx.frequency === 'weekly') return round2(tx.amount * 4.33);
  return round2(tx.amount);
};

export const SubscricaoSimuladorManagerComponent: React.FC = () => {
  // Read-only access to real balances and Radar subscriptions (never writes or mutates)
  const { saldoDigital, profile, transactions, privacyMode } = useFinance();

  // Isolated in-memory simulator state
  const [reservaInput, setReservaInput] = useState<string>('100.00');
  const [precoMensalInput, setPrecoMensalInput] = useState<string>('22.50');
  const [mesesInput, setMesesInput] = useState<string>('3');
  const [minimoSobrarInput, setMinimoSobrarInput] = useState<string>('0.00');
  const [showAnnualCompare, setShowAnnualCompare] = useState<boolean>(false);
  const [precoAnualInput, setPrecoAnualInput] = useState<string>('');
  const [selectedRadarId, setSelectedRadarId] = useState<string>('');
  const [showClientCalc, setShowClientCalc] = useState<boolean>(false);
  const [valorClienteInput, setValorClienteInput] = useState<string>('');

  // Extract recurring expense subscriptions from Radar (read-only)
  const radarSubscriptions = useMemo(() => {
    return transactions
      .filter(
        (tx) =>
          tx.type === 'expense' &&
          (tx.isRecurring ||
            tx.category === 'Subscrições & Tecnologia' ||
            tx.category === 'Domínios & Servidores' ||
            Boolean(tx.renewalDate))
      )
      .map((tx) => ({
        ...tx,
        monthlyEquivalent: getMonthlyEquivalent(tx),
      }))
      .sort((a, b) => b.monthlyEquivalent - a.monthlyEquivalent);
  }, [transactions]);

  const handleSelectRadarSub = (txId: string) => {
    setSelectedRadarId(txId);
    if (!txId) return;
    const found = radarSubscriptions.find((item) => item.id === txId);
    if (!found) return;
    setPrecoMensalInput(found.monthlyEquivalent.toFixed(2));
    if (found.frequency === 'yearly') {
      setPrecoAnualInput(found.amount.toFixed(2));
    }
  };

  const handlePullDigital = () => {
    setReservaInput(Math.max(0, saldoDigital || 0).toFixed(2));
  };

  const handlePullSalvaguarda = () => {
    setReservaInput(Math.max(0, profile.salvaguarda || 0).toFixed(2));
  };

  const handleResetSimulation = () => {
    setReservaInput('100.00');
    setPrecoMensalInput('22.50');
    setMesesInput('3');
    setMinimoSobrarInput('0.00');
    setShowAnnualCompare(false);
    setPrecoAnualInput('');
    setSelectedRadarId('');
    setShowClientCalc(false);
    setValorClienteInput('');
  };

  // Numeric calculations (real Euros € and whole Months ONLY)
  const metrics = useMemo(() => {
    const reserva = round2(parseAmount(reservaInput));
    const precoMensal = round2(parseAmount(precoMensalInput));
    const parsedMeses = Math.floor(parseAmount(mesesInput));
    const meses = Number.isFinite(parsedMeses) && parsedMeses > 0 ? parsedMeses : 0;
    const minimoSobrar = round2(parseAmount(minimoSobrarInput));
    const precoAnual = round2(parseAmount(precoAnualInput));
    const isAnnualActive = showAnnualCompare && precoAnual > 0;

    const totalGasto = round2(precoMensal * meses);
    const saldoFinal = round2(reserva - totalGasto);
    const autonomiaMeses =
      precoMensal > 0
        ? Math.max(0, Math.floor((reserva - minimoSobrar + 1e-9) / precoMensal))
        : 0;

    const equivMensalAnual = isAnnualActive ? round2(precoAnual / 12) : 0;
    const totalDozeMesesMensal = round2(precoMensal * 12);
    const poupancaAnual = isAnnualActive ? round2(totalDozeMesesMensal - precoAnual) : 0;
    const mesEmpate =
      isAnnualActive && precoMensal > 0 ? Math.ceil(precoAnual / precoMensal) : 0;

    // Determine verdict
    const isReady = precoMensal > 0 && meses > 0;
    const isReserveInsufficient =
      isReady && (saldoFinal < minimoSobrar || saldoFinal < 0 || autonomiaMeses < meses);
    const isAnnualBetterThanMonthly =
      isReady && !isReserveInsufficient && isAnnualActive && totalGasto >= precoAnual;

    // Monthly progression rows (capped at 24 rows for clean display)
    const scheduleLimit = Math.min(meses, 24);
    const monthlyTimeline = Array.from({ length: scheduleLimit }, (_, idx) => {
      const m = idx + 1;
      const acumulado = round2(precoMensal * m);
      const restante = round2(reserva - acumulado);
      return {
        month: m,
        acumulado,
        restante,
        belowMin: restante < minimoSobrar || restante < 0,
      };
    });

    // Client payment simulation metrics (isolated)
    const valorCliente = round2(parseAmount(valorClienteInput));
    const hasClientValue = showClientCalc && valorCliente > 0;
    const clientMesesCobertos =
      hasClientValue && precoMensal > 0
        ? Math.max(0, Math.floor((valorCliente + 1e-9) / precoMensal))
        : 0;
    const clientSobraMensal =
      hasClientValue && precoMensal > 0
        ? round2(valorCliente - clientMesesCobertos * precoMensal)
        : 0;
    const clientAnnualAvailable = precoAnual > 0;
    const clientCoversAnnual = clientAnnualAvailable && valorCliente >= precoAnual;
    const clientSobraAnual = clientCoversAnnual ? round2(valorCliente - precoAnual) : 0;
    const clientFaltaAnual =
      clientAnnualAvailable && !clientCoversAnnual ? round2(precoAnual - valorCliente) : 0;
    const clientExtraNeeded =
      clientAnnualAvailable && !clientCoversAnnual && valorCliente > 0
        ? Math.ceil((precoAnual - valorCliente) / valorCliente)
        : 0;

    const quarterClient = round2(valorCliente * 0.25);
    const clientMarginTarget = Math.max(minimoSobrar, quarterClient);
    const clientAnnualMarginTight =
      clientCoversAnnual && (clientSobraAnual <= 0 || clientSobraAnual < clientMarginTarget);
    const clientMonthlyMarginTight =
      hasClientValue &&
      precoMensal > 0 &&
      clientMesesCobertos > 0 &&
      (clientSobraMensal <= 0 || clientSobraMensal < clientMarginTarget);

    return {
      reserva,
      precoMensal,
      meses,
      minimoSobrar,
      precoAnual,
      isAnnualActive,
      totalGasto,
      saldoFinal,
      autonomiaMeses,
      equivMensalAnual,
      poupancaAnual,
      mesEmpate,
      isReady,
      isReserveInsufficient,
      isAnnualBetterThanMonthly,
      monthlyTimeline,
      valorCliente,
      hasClientValue,
      clientMesesCobertos,
      clientSobraMensal,
      clientAnnualAvailable,
      clientCoversAnnual,
      clientSobraAnual,
      clientFaltaAnual,
      clientExtraNeeded,
      clientAnnualMarginTight,
      clientMonthlyMarginTight,
    };
  }, [
    reservaInput,
    precoMensalInput,
    mesesInput,
    minimoSobrarInput,
    showAnnualCompare,
    precoAnualInput,
    showClientCalc,
    valorClienteInput,
  ]);

  const monthLabel = (n: number) => (n === 1 ? 'mês' : 'meses');
  const masked = (text: string) => (privacyMode ? '•••••' : text);

  return (
    <div className="space-y-6">
      {/* HEADER & ISOLATION NOTICE */}
      <div className="glass-panel rounded-3xl border border-cyan-500/25 bg-gradient-to-br from-slate-900/90 via-cyan-950/20 to-slate-950 p-5 sm:p-6 shadow-2xl">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-cyan-500/25 to-blue-600/25 border border-cyan-500/40 text-cyan-300 shrink-0 shadow-lg shadow-cyan-500/10">
              <Timer className="w-6 h-6" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg sm:text-xl font-black text-white tracking-tight">
                  ⏱️ Simulador de Subscrições
                </h2>
                <span className="rounded-lg bg-emerald-500/15 border border-emerald-500/30 px-2.5 py-0.5 text-[11px] font-bold text-emerald-300">
                  Simulação 100% Isolada
                </span>
              </div>
              <p className="mt-1 text-xs sm:text-sm text-slate-300 leading-relaxed max-w-2xl">
                Testa em euros reais quantos meses consegues sustentar uma assinatura mensal, quanto
                sobra no final e se compensa mais pagar ao mês ou esperar pelo plano anual. Nenhuma
                simulação altera os teus saldos reais.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleResetSimulation}
            className="flex items-center justify-center gap-2 rounded-2xl border border-slate-700/80 bg-slate-900/80 px-4 py-2.5 min-h-[44px] text-xs font-semibold text-slate-300 hover:bg-slate-800 hover:text-white transition active:scale-95 shrink-0"
          >
            <RotateCcw className="w-4 h-4 text-cyan-400" />
            <span>Repor Simulação</span>
          </button>
        </div>
      </div>

      {/* MAIN GRID: INPUTS (LEFT) + INDICATORS & VERDICT (RIGHT) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN: INPUT PARAMETERS */}
        <div className="lg:col-span-5 glass-panel rounded-3xl border border-slate-800/90 bg-slate-950/75 p-5 sm:p-6 space-y-5 shadow-xl">
          <div className="flex items-center justify-between border-b border-slate-800/80 pb-3">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Coins className="w-4 h-4 text-cyan-400" />
              <span>Dados da Simulação (Euros & Meses)</span>
            </h3>
            <span className="text-[11px] text-slate-400">Sem impacto real</span>
          </div>

          {/* 1. RESERVA / ORÇAMENTO DISPONÍVEL */}
          <div className="space-y-2">
            <label
              htmlFor="sim-sub-reserva"
              className="block text-xs font-bold text-slate-200"
            >
              Reserva / Orçamento Disponível para esta Subscrição (€)
            </label>

            {/* Quick Fill Buttons */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handlePullDigital}
                className="flex items-center justify-center gap-1.5 rounded-xl border border-cyan-500/30 bg-cyan-500/10 px-3 py-2 min-h-[40px] text-[11px] font-bold text-cyan-300 hover:bg-cyan-500/20 transition active:scale-95"
              >
                <Wallet className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">
                  Puxar Saldo Digital Atual ({masked(`${formatEuro(saldoDigital)} €`)})
                </span>
              </button>
              <button
                type="button"
                onClick={handlePullSalvaguarda}
                className="flex items-center justify-center gap-1.5 rounded-xl border border-indigo-500/30 bg-indigo-500/10 px-3 py-2 min-h-[40px] text-[11px] font-bold text-indigo-300 hover:bg-indigo-500/20 transition active:scale-95"
              >
                <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">
                  Puxar Valor da Salvaguarda ({masked(`${formatEuro(profile.salvaguarda || 0)} €`)})
                </span>
              </button>
            </div>

            <div className="relative">
              <input
                id="sim-sub-reserva"
                type="number"
                step="0.01"
                min="0"
                inputMode="decimal"
                value={reservaInput}
                onChange={(e) => setReservaInput(e.target.value)}
                placeholder="100,00"
                className="w-full rounded-2xl border border-slate-700 bg-slate-900/90 px-4 py-3 pr-10 text-base font-bold font-mono-numeric text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none focus:ring-2 focus:ring-cyan-500/20"
              />
              <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-sm font-bold text-slate-400">
                €
              </span>
            </div>
          </div>

          {/* 2. PREÇO MENSAL DA SUBSCRIÇÃO + RADAR DROPDOWN */}
          <div className="space-y-2.5">
            <label
              htmlFor="sim-sub-mensal"
              className="block text-xs font-bold text-slate-200"
            >
              Preço Mensal da Subscrição (€)
            </label>
            <div className="relative">
              <input
                id="sim-sub-mensal"
                type="number"
                step="0.01"
                min="0"
                inputMode="decimal"
                value={precoMensalInput}
                onChange={(e) => {
                  setPrecoMensalInput(e.target.value);
                  if (selectedRadarId) setSelectedRadarId('');
                }}
                placeholder="22,50"
                className="w-full rounded-2xl border border-slate-700 bg-slate-900/90 px-4 py-3 pr-12 text-base font-bold font-mono-numeric text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none focus:ring-2 focus:ring-cyan-500/20"
              />
              <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">
                €/mês
              </span>
            </div>

            {radarSubscriptions.length > 0 && (
              <div className="space-y-1">
                <label
                  htmlFor="sim-sub-radar"
                  className="block text-[11px] font-medium text-slate-400"
                >
                  Ou escolher do Radar de Subscrições
                </label>
                <select
                  id="sim-sub-radar"
                  value={selectedRadarId}
                  onChange={(e) => handleSelectRadarSub(e.target.value)}
                  className="w-full rounded-xl border border-slate-700/80 bg-slate-900/70 px-3 py-2.5 text-xs text-slate-200 focus:border-cyan-400 focus:outline-none"
                >
                  <option value="">-- Selecionar subscrição registada --</option>
                  {radarSubscriptions.map((sub) => (
                    <option key={sub.id} value={sub.id}>
                      {sub.description} — {formatEuro(sub.monthlyEquivalent)} €/mês
                      {sub.frequency === 'yearly' ? ` (Anual: ${formatEuro(sub.amount)} €)` : ''}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {/* 3. QUANTOS MESES PRETENDE MANTER ATIVA */}
          <div className="space-y-2">
            <label
              htmlFor="sim-sub-meses"
              className="block text-xs font-bold text-slate-200"
            >
              Durante quantos meses pretendes manter ativa?
            </label>
            <div className="relative">
              <input
                id="sim-sub-meses"
                type="number"
                step="1"
                min="1"
                inputMode="numeric"
                value={mesesInput}
                onChange={(e) => setMesesInput(e.target.value)}
                placeholder="3"
                className="w-full rounded-2xl border border-slate-700 bg-slate-900/90 px-4 py-3 pr-16 text-base font-bold font-mono-numeric text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none focus:ring-2 focus:ring-cyan-500/20"
              />
              <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">
                {monthLabel(metrics.meses)}
              </span>
            </div>
            <div className="grid grid-cols-5 gap-1.5">
              {[1, 2, 3, 6, 12].map((m) => {
                const active = metrics.meses === m;
                return (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMesesInput(String(m))}
                    className={`rounded-xl py-2 min-h-[38px] text-xs font-bold transition active:scale-95 ${
                      active
                        ? 'bg-cyan-500 text-slate-950 shadow-md shadow-cyan-500/20'
                        : 'bg-slate-900 border border-slate-800 text-slate-300 hover:border-cyan-500/40 hover:text-white'
                    }`}
                  >
                    {m} {m === 1 ? 'mês' : 'meses'}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 4. MÍNIMO QUE QUER QUE SOBRE NO FINAL */}
          <div className="space-y-2">
            <label
              htmlFor="sim-sub-minimo"
              className="block text-xs font-bold text-slate-200"
            >
              Mínimo que queres que sobre no final (€) <span className="text-slate-400 font-normal">(Opcional)</span>
            </label>
            <div className="relative">
              <input
                id="sim-sub-minimo"
                type="number"
                step="0.01"
                min="0"
                inputMode="decimal"
                value={minimoSobrarInput}
                onChange={(e) => setMinimoSobrarInput(e.target.value)}
                placeholder="0,00"
                className="w-full rounded-2xl border border-slate-700 bg-slate-900/90 px-4 py-3 pr-10 text-sm font-bold font-mono-numeric text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none focus:ring-2 focus:ring-cyan-500/20"
              />
              <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-sm font-bold text-slate-400">
                €
              </span>
            </div>
          </div>

          {/* 5. BOTÃO OPCIONAL: COMPARAR COM PLANO ANUAL */}
          <div className="pt-1 border-t border-slate-800/80 space-y-3">
            <button
              type="button"
              onClick={() => setShowAnnualCompare((prev) => !prev)}
              className={`w-full flex items-center justify-between rounded-2xl border px-4 py-3 min-h-[44px] text-xs font-bold transition active:scale-[0.99] ${
                showAnnualCompare
                  ? 'border-amber-500/40 bg-amber-500/10 text-amber-300'
                  : 'border-slate-700/80 bg-slate-900/80 text-slate-200 hover:border-cyan-500/40'
              }`}
            >
              <span className="flex items-center gap-2">
                <Scale className="w-4 h-4 text-amber-400" />
                <span>⚖️ Comparar com Plano Anual</span>
              </span>
              {showAnnualCompare ? (
                <ChevronUp className="w-4 h-4 text-amber-300" />
              ) : (
                <ChevronDown className="w-4 h-4 text-slate-400" />
              )}
            </button>

            {showAnnualCompare && (
              <div className="rounded-2xl border border-amber-500/25 bg-amber-950/15 p-3.5 space-y-2 animate-fadeIn">
                <label
                  htmlFor="sim-sub-anual"
                  className="block text-xs font-bold text-amber-200"
                >
                  Preço do Plano Anual (€)
                </label>
                <div className="relative">
                  <input
                    id="sim-sub-anual"
                    type="number"
                    step="0.01"
                    min="0"
                    inputMode="decimal"
                    value={precoAnualInput}
                    onChange={(e) => setPrecoAnualInput(e.target.value)}
                    placeholder="180,00"
                    className="w-full rounded-xl border border-amber-500/35 bg-slate-900/90 px-4 py-2.5 pr-16 text-sm font-bold font-mono-numeric text-white placeholder-slate-500 focus:border-amber-400 focus:outline-none"
                  />
                  <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-amber-300">
                    €/ano
                  </span>
                </div>
                <p className="text-[11px] text-slate-400">
                  Compara o pagamento de 12 meses seguidos no plano mensal com o valor único anual.
                </p>
              </div>
            )}
          </div>

          {/* 6. BOTÃO OPCIONAL: CALCULAR COM PAGAMENTO DE CLIENTE */}
          <div className="pt-1 border-t border-slate-800/80 space-y-3">
            <button
              type="button"
              onClick={() => setShowClientCalc((prev) => !prev)}
              className={`w-full flex items-center justify-between rounded-2xl border px-4 py-3 min-h-[44px] text-xs font-bold transition active:scale-[0.99] ${
                showClientCalc
                  ? 'border-cyan-500/45 bg-cyan-500/10 text-cyan-300'
                  : 'border-slate-700/80 bg-slate-900/80 text-slate-200 hover:border-cyan-500/40'
              }`}
            >
              <span className="flex items-center gap-2">
                <Briefcase className="w-4 h-4 text-cyan-400" />
                <span>💼 Calcular com Pagamento de Cliente</span>
              </span>
              {showClientCalc ? (
                <ChevronUp className="w-4 h-4 text-cyan-300" />
              ) : (
                <ChevronDown className="w-4 h-4 text-slate-400" />
              )}
            </button>

            {showClientCalc && (
              <div className="rounded-2xl border border-cyan-500/25 bg-cyan-950/15 p-3.5 space-y-3 animate-fadeIn">
                <div className="space-y-1.5">
                  <label
                    htmlFor="sim-sub-cliente"
                    className="block text-xs font-bold text-cyan-200"
                  >
                    Valor pago pelo cliente (€)
                  </label>
                  <div className="relative">
                    <input
                      id="sim-sub-cliente"
                      type="number"
                      step="0.01"
                      min="0"
                      inputMode="decimal"
                      value={valorClienteInput}
                      onChange={(e) => setValorClienteInput(e.target.value)}
                      placeholder="150,00"
                      className="w-full rounded-xl border border-cyan-500/35 bg-slate-900/90 px-4 py-2.5 pr-10 text-sm font-bold font-mono-numeric text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
                    />
                    <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-cyan-300">
                      €
                    </span>
                  </div>
                </div>

                {/* Quick client payment chips */}
                <div className="grid grid-cols-4 gap-1.5">
                  {[45, 105, 150, 170].map((val) => {
                    const active = round2(parseAmount(valorClienteInput)) === val;
                    return (
                      <button
                        key={val}
                        type="button"
                        onClick={() => setValorClienteInput(val.toFixed(2))}
                        className={`rounded-xl py-2 min-h-[36px] text-xs font-bold font-mono-numeric transition active:scale-95 ${
                          active
                            ? 'bg-cyan-500 text-slate-950 shadow-sm shadow-cyan-500/20'
                            : 'bg-slate-900 border border-slate-800 text-slate-300 hover:border-cyan-500/40 hover:text-white'
                        }`}
                      >
                        {val} €
                      </button>
                    );
                  })}
                </div>

                {!showAnnualCompare && (
                  <div className="space-y-1.5 pt-1 border-t border-cyan-500/15">
                    <label
                      htmlFor="sim-sub-cliente-anual"
                      className="block text-[11px] font-semibold text-slate-300"
                    >
                      Preço do Plano Anual (€) para avaliar cobertura anual
                    </label>
                    <div className="relative">
                      <input
                        id="sim-sub-cliente-anual"
                        type="number"
                        step="0.01"
                        min="0"
                        inputMode="decimal"
                        value={precoAnualInput}
                        onChange={(e) => setPrecoAnualInput(e.target.value)}
                        placeholder="180,00"
                        className="w-full rounded-xl border border-slate-700 bg-slate-900/90 px-3.5 py-2 pr-14 text-xs font-bold font-mono-numeric text-white placeholder-slate-500 focus:border-amber-400 focus:outline-none"
                      />
                      <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[11px] font-bold text-slate-400">
                        €/ano
                      </span>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* RIGHT COLUMN: REAL-TIME CARDS + VERDICT + BREAKDOWN */}
        <div className="lg:col-span-7 space-y-5">
          {/* 3 REAL-TIME INDICATOR CARDS */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {/* CARTÃO 1: COM QUANTO FICAS NO FINAL */}
            <div
              className={`rounded-3xl border p-4 sm:p-5 shadow-lg transition-colors ${
                !metrics.isReady
                  ? 'border-slate-800 bg-slate-900/70'
                  : metrics.saldoFinal < metrics.minimoSobrar || metrics.saldoFinal < 0
                    ? 'border-rose-500/40 bg-gradient-to-br from-rose-950/40 to-slate-950'
                    : 'border-emerald-500/40 bg-gradient-to-br from-emerald-950/35 to-slate-950'
              }`}
            >
              <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-slate-400">
                <span>Com quanto ficas no final</span>
                <Wallet className="w-4 h-4 text-cyan-400 shrink-0" />
              </div>
              <div
                className={`mt-2.5 text-2xl sm:text-3xl font-black font-mono-numeric tracking-tight ${
                  !metrics.isReady
                    ? 'text-slate-300'
                    : metrics.saldoFinal < metrics.minimoSobrar || metrics.saldoFinal < 0
                      ? 'text-rose-400'
                      : 'text-emerald-400'
                }`}
              >
                {masked(`${formatEuro(metrics.saldoFinal)} €`)}
              </div>
              <p className="mt-1.5 text-[11px] text-slate-400">
                {metrics.minimoSobrar > 0
                  ? `Mínimo desejado: ${masked(`${formatEuro(metrics.minimoSobrar)} €`)}`
                  : 'Saldo restante após o período'}
              </p>
            </div>

            {/* CARTÃO 2: TOTAL GASTO NO PERÍODO */}
            <div className="rounded-3xl border border-slate-800 bg-gradient-to-br from-slate-900/85 to-slate-950 p-4 sm:p-5 shadow-lg">
              <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-slate-400">
                <span>Total gasto no período</span>
                <CalendarClock className="w-4 h-4 text-blue-400 shrink-0" />
              </div>
              <div className="mt-2.5 text-2xl sm:text-3xl font-black font-mono-numeric tracking-tight text-white">
                {masked(`${formatEuro(metrics.totalGasto)} €`)}
              </div>
              <p className="mt-1.5 text-[11px] text-slate-400">
                Durante {metrics.meses} {monthLabel(metrics.meses)} ({formatEuro(metrics.precoMensal)} €/mês)
              </p>
            </div>

            {/* CARTÃO 3: AUTONOMIA DA RESERVA */}
            <div
              className={`rounded-3xl border p-4 sm:p-5 shadow-lg transition-colors ${
                !metrics.isReady
                  ? 'border-slate-800 bg-slate-900/70'
                  : metrics.autonomiaMeses < metrics.meses
                    ? 'border-amber-500/40 bg-gradient-to-br from-amber-950/35 to-slate-950'
                    : 'border-cyan-500/40 bg-gradient-to-br from-cyan-950/35 to-slate-950'
              }`}
            >
              <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-slate-400">
                <span>Autonomia da Reserva</span>
                <Clock className="w-4 h-4 text-cyan-400 shrink-0" />
              </div>
              <div
                className={`mt-2.5 text-2xl sm:text-3xl font-black font-mono-numeric tracking-tight ${
                  !metrics.isReady
                    ? 'text-slate-300'
                    : metrics.autonomiaMeses < metrics.meses
                      ? 'text-amber-300'
                      : 'text-cyan-300'
                }`}
              >
                {metrics.precoMensal > 0
                  ? `${metrics.autonomiaMeses} ${monthLabel(metrics.autonomiaMeses)}`
                  : '0 meses'}
              </div>
              <p className="mt-1.5 text-[11px] text-slate-400">
                {metrics.minimoSobrar > 0
                  ? `Meses inteiros sem baixar de ${formatEuro(metrics.minimoSobrar)} €`
                  : 'Meses inteiros até chegar a 0,00 €'}
              </p>
            </div>
          </div>

          {/* ANNUAL PLAN INFO LINE (IF ANNUAL COMPARISON ACTIVE) */}
          {metrics.isAnnualActive && metrics.precoMensal > 0 && (
            <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs sm:text-sm text-amber-100 flex items-start gap-2.5">
              <Sparkles className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <p className="leading-relaxed">
                {metrics.poupancaAnual >= 0 ? (
                  <>
                    <strong className="text-amber-300">Plano Anual:</strong>{' '}
                    {formatEuro(metrics.precoAnual)} € (equivale a{' '}
                    <strong className="font-mono-numeric">{formatEuro(metrics.equivMensalAnual)} €/mês</strong> —
                    poupas <strong className="font-mono-numeric text-emerald-300">{formatEuro(metrics.poupancaAnual)} €</strong>{' '}
                    por ano face ao mensal. A partir do mês{' '}
                    <strong className="font-mono-numeric">{metrics.mesEmpate}</strong>, o anual já compensa).
                  </>
                ) : (
                  <>
                    <strong className="text-amber-300">Plano Anual:</strong>{' '}
                    {formatEuro(metrics.precoAnual)} € (equivale a{' '}
                    <strong className="font-mono-numeric">{formatEuro(metrics.equivMensalAnual)} €/mês</strong> — fica{' '}
                    <strong className="font-mono-numeric text-rose-300">
                      {formatEuro(Math.abs(metrics.poupancaAnual))} €
                    </strong>{' '}
                    mais caro por ano do que pagar mensalmente).
                  </>
                )}
              </p>
            </div>
          )}

          {/* SMART ALERTS & AUTOMATIC VERDICT BOX */}
          <div className="glass-panel rounded-3xl border border-slate-800 bg-slate-950/85 p-5 sm:p-6 shadow-xl space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Veredicto Automático da Decisão
              </span>
              {metrics.isReady && (
                <span
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-bold ${
                    metrics.isReserveInsufficient
                      ? 'bg-rose-500/15 text-rose-300 border border-rose-500/30'
                      : metrics.isAnnualBetterThanMonthly
                        ? 'bg-blue-500/15 text-blue-300 border border-blue-500/30'
                        : 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                  }`}
                >
                  {metrics.isReserveInsufficient
                    ? 'Aguardar / Reforçar'
                    : metrics.isAnnualBetterThanMonthly
                      ? 'Compensa Anual'
                      : 'Seguro no Mensal'}
                </span>
              )}
            </div>

            {!metrics.isReady ? (
              <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4 text-xs sm:text-sm text-slate-400">
                Preenche o <strong>Preço Mensal da Subscrição (€)</strong> e o número de{' '}
                <strong>meses</strong> para gerar a recomendação automática em euros reais.
              </div>
            ) : metrics.isReserveInsufficient ? (
              /* ALERTA 1: RESERVA INSUFICIENTE OU USO PROLONGADO (VERMELHO / LARANJA) */
              <div className="rounded-2xl border border-rose-500/40 bg-gradient-to-r from-rose-950/60 via-orange-950/40 to-slate-900/80 p-4 sm:p-5 flex items-start gap-3.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-500/20 border border-rose-500/40 text-rose-300 shrink-0">
                  {metrics.isAnnualActive ? (
                    <AlertOctagon className="w-5 h-5" />
                  ) : (
                    <AlertTriangle className="w-5 h-5 text-amber-400" />
                  )}
                </div>
                <div className="text-xs sm:text-sm text-rose-100 leading-relaxed">
                  {metrics.isAnnualActive ? (
                    metrics.reserva < metrics.precoAnual ? (
                      <p>
                        🚨 <strong className="text-white">Não avances agora:</strong> Com uma reserva de{' '}
                        <strong>{masked(`${formatEuro(metrics.reserva)} €`)}</strong>, o dinheiro só chega para{' '}
                        <strong>
                          {metrics.autonomiaMeses} {monthLabel(metrics.autonomiaMeses)}
                        </strong>{' '}
                        e não é suficiente para manter esta assinatura a longo prazo. Espera e junta mais{' '}
                        <strong className="text-amber-300">
                          {formatEuro(round2(metrics.precoAnual - metrics.reserva))} €
                        </strong>{' '}
                        para recorreres diretamente ao plano anual (onde poupas{' '}
                        <strong className="text-emerald-300">
                          {formatEuro(Math.max(0, metrics.poupancaAnual))} €
                        </strong>
                        ).
                      </p>
                    ) : (
                      <p>
                        🚨 <strong className="text-white">Não avances no plano mensal:</strong> Com uma
                        reserva de <strong>{masked(`${formatEuro(metrics.reserva)} €`)}</strong> e o mínimo
                        definido de <strong>{formatEuro(metrics.minimoSobrar)} €</strong>, o plano mensal só
                        suporta{' '}
                        <strong>
                          {metrics.autonomiaMeses} {monthLabel(metrics.autonomiaMeses)}
                        </strong>
                        . Como a tua reserva já cobre os{' '}
                        <strong className="text-amber-300">{formatEuro(metrics.precoAnual)} €</strong> do plano
                        anual, pondera escolher diretamente o plano anual (onde poupas{' '}
                        <strong className="text-emerald-300">
                          {formatEuro(Math.max(0, metrics.poupancaAnual))} €
                        </strong>{' '}
                        num ano).
                      </p>
                    )
                  ) : (
                    <p>
                      ⚠️ <strong className="text-amber-200">Alerta de Reserva:</strong> Com{' '}
                      <strong>{masked(`${formatEuro(metrics.reserva)} €`)}</strong>, esta assinatura esgota o
                      teu orçamento ao fim de{' '}
                      <strong>
                        {metrics.autonomiaMeses} {monthLabel(metrics.autonomiaMeses)}
                      </strong>{' '}
                      (ficarias com{' '}
                      <strong className="text-rose-300">
                        {masked(`${formatEuro(metrics.saldoFinal)} €`)}
                      </strong>
                      ). Não avances para{' '}
                      <strong>
                        {metrics.meses} {monthLabel(metrics.meses)}
                      </strong>{' '}
                      — aguarda até reforçares a tua reserva.
                    </p>
                  )}
                </div>
              </div>
            ) : metrics.isAnnualBetterThanMonthly ? (
              /* ALERTA 2: PLANO ANUAL COMPENSA MAIS QUE O MENSAL (AZUL / AMARELO) */
              <div className="rounded-2xl border border-blue-500/40 bg-gradient-to-r from-blue-950/60 via-amber-950/25 to-slate-900/80 p-4 sm:p-5 flex items-start gap-3.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-500/20 border border-blue-500/40 text-amber-300 shrink-0">
                  <Lightbulb className="w-5 h-5" />
                </div>
                <div className="text-xs sm:text-sm text-blue-100 leading-relaxed">
                  {metrics.reserva < metrics.precoAnual ? (
                    <p>
                      💡 <strong className="text-amber-200">Conselho Estratégico:</strong> Para manteres este
                      serviço durante{' '}
                      <strong>
                        {metrics.meses} {monthLabel(metrics.meses)}
                      </strong>
                      , pagar ao mês fica mais caro do que o plano anual. Espera mais um pouco e, quando
                      juntares mais{' '}
                      <strong className="text-amber-300">
                        {formatEuro(round2(metrics.precoAnual - metrics.reserva))} €
                      </strong>
                      , avança diretamente para a subscrição anual.
                    </p>
                  ) : (
                    <p>
                      💡 <strong className="text-amber-200">Conselho Estratégico:</strong> Para manteres este
                      serviço durante{' '}
                      <strong>
                        {metrics.meses} {monthLabel(metrics.meses)}
                      </strong>
                      , pagar ao mês custa{' '}
                      <strong>{formatEuro(metrics.totalGasto)} €</strong> — mais caro do que o plano anual (
                      <strong>{formatEuro(metrics.precoAnual)} €</strong>). Como a tua reserva já cobre o
                      valor anual, avança diretamente para a subscrição anual e poupa{' '}
                      <strong className="text-emerald-300">
                        {formatEuro(round2(metrics.totalGasto - metrics.precoAnual))} €
                      </strong>
                      .
                    </p>
                  )}
                </div>
              </div>
            ) : (
              /* ALERTA 3: SEGURO NO MENSAL A CURTO PRAZO (VERDE) */
              <div className="rounded-2xl border border-emerald-500/40 bg-gradient-to-r from-emerald-950/55 via-teal-950/30 to-slate-900/80 p-4 sm:p-5 flex items-start gap-3.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 shrink-0">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
                <div className="text-xs sm:text-sm text-emerald-100 leading-relaxed">
                  <p>
                    ✅ <strong className="text-white">Cenário Seguro:</strong> É seguro assinar já o plano
                    mensal durante{' '}
                    <strong>
                      {metrics.meses} {monthLabel(metrics.meses)}
                    </strong>
                    . Vais gastar <strong>{formatEuro(metrics.totalGasto)} €</strong> e ainda te sobram{' '}
                    <strong className="text-emerald-300">
                      {masked(`${formatEuro(metrics.saldoFinal)} €`)}
                    </strong>{' '}
                    da tua reserva.
                    {metrics.isAnnualActive && metrics.totalGasto < metrics.precoAnual && (
                      <>
                        {' '}
                        Como vais usar por pouco tempo, o plano mensal fica mais barato do que pagar{' '}
                        <strong>{formatEuro(metrics.precoAnual)} €</strong> pelo ano inteiro.
                      </>
                    )}
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* 3 NOTAS DIRETAS: PAGAMENTO DE CLIENTE (QUANDO PREENCHIDO) */}
          {metrics.hasClientValue && (
            <div className="glass-panel rounded-3xl border border-cyan-500/35 bg-gradient-to-br from-slate-950 via-cyan-950/15 to-slate-950 p-5 sm:p-6 shadow-xl space-y-3 animate-fadeIn">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 pb-3">
                <div className="flex items-center gap-2">
                  <Briefcase className="w-4 h-4 text-cyan-400" />
                  <span className="text-xs font-bold uppercase tracking-wider text-cyan-300">
                    Análise com Pagamento de Cliente ({masked(`${formatEuro(metrics.valorCliente)} €`)})
                  </span>
                </div>
                <span className="text-[11px] text-slate-400">Apenas euros e meses inteiros</span>
              </div>

              {/* NOTA 1 — COBERTURA DO PLANO ANUAL */}
              <div
                className={`rounded-2xl border p-3.5 text-xs sm:text-sm leading-relaxed ${
                  !metrics.clientAnnualAvailable
                    ? 'border-slate-800 bg-slate-900/60 text-slate-300'
                    : metrics.clientCoversAnnual
                      ? 'border-emerald-500/35 bg-emerald-950/30 text-emerald-100'
                      : 'border-blue-500/35 bg-blue-950/30 text-blue-100'
                }`}
              >
                <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                  Nota 1 — Cobertura do Plano Anual
                </span>
                {!metrics.clientAnnualAvailable ? (
                  <p>
                    📌 Preenche o <strong>Preço do Plano Anual (€)</strong> no painel ao lado para
                    calcular quantos clientes deste valor cobrem a anuidade.
                  </p>
                ) : metrics.clientCoversAnnual ? (
                  <p>
                    ✅ Este cliente já te pagou o suficiente para cobrir o plano anual (sobram{' '}
                    <strong className="font-mono-numeric text-emerald-300">
                      {masked(`${formatEuro(metrics.clientSobraAnual)} €`)}
                    </strong>
                    ).
                  </p>
                ) : (
                  <p>
                    📌 Faltam{' '}
                    <strong className="font-mono-numeric text-amber-300">
                      {masked(`${formatEuro(metrics.clientFaltaAnual)} €`)}
                    </strong>{' '}
                    para o plano anual — precisas de mais{' '}
                    <strong className="font-mono-numeric text-white">
                      {metrics.clientExtraNeeded}
                    </strong>{' '}
                    {metrics.clientExtraNeeded === 1 ? 'cliente' : 'clientes'} deste valor para fechar o
                    objetivo.
                  </p>
                )}
              </div>

              {/* NOTA 2 — COBERTURA NO PLANO MENSAL */}
              <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-3.5 text-xs sm:text-sm text-slate-100 leading-relaxed">
                <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                  Nota 2 — Cobertura no Plano Mensal
                </span>
                {metrics.precoMensal > 0 ? (
                  <p>
                    🗓️ No plano mensal, este único cliente cobre-te{' '}
                    <strong className="font-mono-numeric text-cyan-300">
                      {metrics.clientMesesCobertos} {monthLabel(metrics.clientMesesCobertos)}
                    </strong>{' '}
                    {metrics.clientMesesCobertos === 1 ? 'completo' : 'completos'} de assinatura (sobram{' '}
                    <strong className="font-mono-numeric text-white">
                      {masked(`${formatEuro(metrics.clientSobraMensal)} €`)}
                    </strong>
                    ).
                  </p>
                ) : (
                  <p className="text-slate-400">
                    Define um <strong>Preço Mensal da Subscrição (€)</strong> acima de 0,00 € para
                    calcular os meses cobertos.
                  </p>
                )}
              </div>

              {/* NOTA 3 — ALERTA DE MARGEM DE SEGURANÇA / LUCRO DO CLIENTE */}
              {metrics.precoMensal > 0 && (
                <div
                  className={`rounded-2xl border p-3.5 text-xs sm:text-sm leading-relaxed ${
                    metrics.clientCoversAnnual
                      ? metrics.clientAnnualMarginTight
                        ? 'border-amber-500/45 bg-gradient-to-r from-amber-950/55 to-rose-950/40 text-amber-100'
                        : 'border-emerald-500/35 bg-emerald-950/30 text-emerald-100'
                      : metrics.clientMesesCobertos === 0 || metrics.clientMonthlyMarginTight
                        ? 'border-amber-500/45 bg-gradient-to-r from-amber-950/55 to-rose-950/40 text-amber-100'
                        : 'border-emerald-500/35 bg-emerald-950/30 text-emerald-100'
                  }`}
                >
                  <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                    Nota 3 — Margem de Segurança & Lucro do Cliente
                  </span>
                  {metrics.clientCoversAnnual ? (
                    metrics.clientAnnualMarginTight ? (
                      <p>
                        ⚠️ <strong className="text-amber-300">Atenção à Margem do Cliente:</strong> Este
                        cliente chega para pagar <strong>o plano anual</strong>, mas se usares o valor
                        pago por ele para cobrir esta subscrição, ficas praticamente sem margem de
                        segurança nem lucro deste trabalho (sobram apenas{' '}
                        <strong className="font-mono-numeric text-rose-300">
                          {masked(`${formatEuro(metrics.clientSobraAnual)} €`)}
                        </strong>
                        ).
                      </p>
                    ) : (
                      <p>
                        ✅ <strong className="text-emerald-300">Margem Saudável no Plano Anual:</strong>{' '}
                        Este cliente cobre o plano anual e ainda reténs{' '}
                        <strong className="font-mono-numeric text-emerald-300">
                          {masked(`${formatEuro(metrics.clientSobraAnual)} €`)}
                        </strong>{' '}
                        de margem de segurança e lucro deste trabalho.
                      </p>
                    )
                  ) : metrics.clientMesesCobertos === 0 ? (
                    <p>
                      ⚠️ <strong className="text-amber-300">Atenção à Margem do Cliente:</strong> O valor
                      pago pelo cliente ({masked(`${formatEuro(metrics.valorCliente)} €`)}) não chega para
                      pagar 1 mês completo da assinatura ({formatEuro(metrics.precoMensal)} €/mês), não
                      deixando margem nem lucro se for usado para esta subscrição.
                    </p>
                  ) : metrics.clientMonthlyMarginTight ? (
                    <p>
                      ⚠️ <strong className="text-amber-300">Atenção à Margem do Cliente:</strong> Este
                      cliente chega para pagar{' '}
                      <strong>
                        {metrics.clientMesesCobertos} {monthLabel(metrics.clientMesesCobertos)}
                      </strong>
                      , mas se usares o valor pago por ele para cobrir esta subscrição, ficas
                      praticamente sem margem de segurança nem lucro deste trabalho (sobram apenas{' '}
                      <strong className="font-mono-numeric text-rose-300">
                        {masked(`${formatEuro(metrics.clientSobraMensal)} €`)}
                      </strong>
                      ).
                    </p>
                  ) : (
                    <p>
                      ✅ <strong className="text-emerald-300">Margem Saudável no Plano Mensal:</strong> Ao
                      cobrir{' '}
                      <strong>
                        {metrics.clientMesesCobertos} {monthLabel(metrics.clientMesesCobertos)}
                      </strong>
                      , ainda reténs{' '}
                      <strong className="font-mono-numeric text-emerald-300">
                        {masked(`${formatEuro(metrics.clientSobraMensal)} €`)}
                      </strong>{' '}
                      de margem de segurança e lucro deste trabalho.
                    </p>
                  )}
                </div>
              )}
            </div>
          )}

          {/* MONTH-BY-MONTH RESERVE PROJECTION TABLE (REAL EUROS ONLY) */}
          {metrics.isReady && metrics.monthlyTimeline.length > 0 && (
            <div className="glass-panel rounded-3xl border border-slate-800/90 bg-slate-950/75 p-5 shadow-xl space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-300">
                  Evolução Mês a Mês da Reserva
                </h4>
                {metrics.meses > 24 && (
                  <span className="text-[11px] text-slate-400">
                    A mostrar os primeiros 24 de {metrics.meses} meses
                  </span>
                )}
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-800 text-[11px] font-bold uppercase text-slate-400">
                      <th className="py-2 pr-3">Mês</th>
                      <th className="py-2 px-3">Custo Mensal</th>
                      <th className="py-2 px-3">Gasto Acumulado</th>
                      <th className="py-2 pl-3 text-right">Reserva Restante</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60 text-xs">
                    {metrics.monthlyTimeline.map((row) => (
                      <tr key={row.month} className="hover:bg-slate-900/40 transition-colors">
                        <td className="py-2.5 pr-3 font-bold text-slate-200">
                          Mês {row.month}
                        </td>
                        <td className="py-2.5 px-3 font-mono-numeric text-slate-300">
                          -{formatEuro(metrics.precoMensal)} €
                        </td>
                        <td className="py-2.5 px-3 font-mono-numeric text-slate-300">
                          {formatEuro(row.acumulado)} €
                        </td>
                        <td
                          className={`py-2.5 pl-3 text-right font-mono-numeric font-bold ${
                            row.belowMin ? 'text-rose-400' : 'text-emerald-400'
                          }`}
                        >
                          {masked(`${formatEuro(row.restante)} €`)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export const SubscricaoSimuladorManager = memo(SubscricaoSimuladorManagerComponent);
