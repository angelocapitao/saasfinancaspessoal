import React, { useState, useEffect } from 'react';
import {
  X,
  ArrowDownRight,
  ArrowUpRight,
  Calendar,
  Tag,
  CreditCard,
  FileText,
  Clock,
  CalendarPlus,
  Bell,
  Wallet,
  Coins,
  TrendingUp,
} from 'lucide-react';
import {
  Transaction,
  TransactionCategory,
  TransactionType,
  PaymentMethod,
  RecurrenceFrequency,
  IncomeOrigin,
  ExpenseOrigin,
  DEFAULT_INCOME_ORIGINS,
  DEFAULT_EXPENSE_ORIGINS,
} from '../../types/finance';
import { useFinance } from '../../context/FinanceContext';
import { openGoogleCalendarReminder } from '../../lib/calendar';

interface TransactionModalProps {
  isOpen: boolean;
  onClose: () => void;
  transactionToEdit?: Transaction | null;
  defaultType?: TransactionType;
}

const EXPENSE_PAYMENT_METHODS: PaymentMethod[] = [
  'Cartão MB / Débito',
  'MB WAY',
  'Transferência Bancária',
  'Dinheiro',
  'Cartão de Crédito',
  'Débito Direto',
];

const INCOME_PAYMENT_METHODS: PaymentMethod[] = [
  'Transferência Bancária',
  'MB WAY',
  'Dinheiro',
];

const EXPENSE_CATEGORY_PRESETS = [
  'Despesas recorrentes',
  'Subscrição',
  'Alimentação',
  'Transporte',
  'Lazer',
  'Equipamento',
];

export const TransactionModal: React.FC<TransactionModalProps> = ({
  isOpen,
  onClose,
  transactionToEdit,
  defaultType = 'expense',
}) => {
  const { addTransaction, updateTransaction, profile } = useFinance();

  const [type, setType] = useState<TransactionType>(defaultType);
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState<TransactionCategory>('Despesas recorrentes');
  const [incomeOrigin, setIncomeOrigin] = useState<IncomeOrigin>('Fonte de Rendimento Mensal');
  const [expenseOrigin, setExpenseOrigin] = useState<ExpenseOrigin>('Dinheiro Digital');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Cartão MB / Débito');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [notes, setNotes] = useState('');

  // Subscriptions & Recurring
  const [isRecurring, setIsRecurring] = useState(false);
  const [renewalDate, setRenewalDate] = useState('');
  const [frequency, setFrequency] = useState<RecurrenceFrequency>('monthly');
  const [reminderDaysBefore, setReminderDaysBefore] = useState(3);

  useEffect(() => {
    if (isOpen) {
      if (transactionToEdit) {
        setType(transactionToEdit.type);
        setDescription(transactionToEdit.description);
        setAmount(transactionToEdit.amount.toString());
        setCategory(transactionToEdit.category);
        setPaymentMethod(transactionToEdit.paymentMethod);
        setDate(transactionToEdit.date);
        setNotes(transactionToEdit.notes || '');
        setIsRecurring(transactionToEdit.isRecurring || false);
        setRenewalDate(transactionToEdit.renewalDate || '');
        setFrequency(transactionToEdit.frequency || 'monthly');
        setReminderDaysBefore(transactionToEdit.reminderDaysBefore || 3);

        if (transactionToEdit.type === 'income') {
          const origin = transactionToEdit.fundOrigin;
          if (
            origin === 'Fonte de Rendimento Mensal' ||
            origin === 'Dinheiro Digital' ||
            origin === 'Dinheiro Guardado (Físico)'
          ) {
            setIncomeOrigin(origin);
          } else if (transactionToEdit.accountSource === 'fisico') {
            setIncomeOrigin('Dinheiro Guardado (Físico)');
          } else {
            setIncomeOrigin('Fonte de Rendimento Mensal');
          }
        } else {
          const origin = transactionToEdit.fundOrigin;
          if (origin === 'Dinheiro Físico (Guardado)' || transactionToEdit.accountSource === 'fisico') {
            setExpenseOrigin('Dinheiro Físico (Guardado)');
          } else {
            setExpenseOrigin('Dinheiro Digital');
          }
        }
      } else {
        setType(defaultType);
        setDescription('');
        setAmount('');
        if (defaultType === 'income') {
          setIncomeOrigin('Fonte de Rendimento Mensal');
          setCategory('Fonte de Rendimento Mensal');
          setPaymentMethod('Transferência Bancária');
        } else {
          setExpenseOrigin('Dinheiro Digital');
          setCategory('Despesas recorrentes');
          setPaymentMethod('Cartão MB / Débito');
        }
        const today = new Date().toISOString().split('T')[0];
        setDate(today);
        setNotes('');
        setIsRecurring(false);
        setRenewalDate(today);
        setFrequency('monthly');
        setReminderDaysBefore(3);
      }
    }
  }, [isOpen, transactionToEdit, defaultType]);

  if (!isOpen) return null;

  const handleSelectIncomeOrigin = (origin: IncomeOrigin) => {
    setIncomeOrigin(origin);
    if (
      !category ||
      DEFAULT_INCOME_ORIGINS.includes(category as IncomeOrigin) ||
      category === 'Fonte de rendimento mensal' ||
      category === 'Dinheiro guardado'
    ) {
      setCategory(origin);
    }
    if (origin === 'Dinheiro Guardado (Físico)') {
      setPaymentMethod('Dinheiro');
    } else if (paymentMethod === 'Dinheiro') {
      setPaymentMethod('Transferência Bancária');
    }
  };

  const handleSelectExpenseOrigin = (origin: ExpenseOrigin) => {
    setExpenseOrigin(origin);
    if (origin === 'Dinheiro Físico (Guardado)') {
      setPaymentMethod('Dinheiro');
    } else if (paymentMethod === 'Dinheiro') {
      setPaymentMethod('Cartão MB / Débito');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numAmount = parseFloat(amount);
    if (isNaN(numAmount) || numAmount <= 0) return;

    const selectedOrigin = type === 'income' ? incomeOrigin : expenseOrigin;
    const isPhysical =
      selectedOrigin === 'Dinheiro Guardado (Físico)' ||
      selectedOrigin === 'Dinheiro Físico (Guardado)';

    const chosenPayment =
      type === 'income'
        ? isPhysical
          ? 'Dinheiro'
          : paymentMethod === 'Dinheiro'
          ? 'Transferência Bancária'
          : paymentMethod
        : isPhysical
        ? 'Dinheiro'
        : paymentMethod;

    const payload = {
      description: description.trim(),
      amount: numAmount,
      type,
      category:
        type === 'income'
          ? category.trim() || incomeOrigin
          : category.trim() || 'Despesas recorrentes',
      paymentMethod: chosenPayment,
      accountSource: (isPhysical ? 'fisico' : 'digital') as 'digital' | 'fisico',
      fundOrigin: selectedOrigin,
      date,
      notes: notes.trim(),
      isRecurring,
      renewalDate: isRecurring ? renewalDate || date : undefined,
      frequency: isRecurring ? frequency : undefined,
      reminderDaysBefore: isRecurring ? reminderDaysBefore : undefined,
    };

    if (transactionToEdit) {
      updateTransaction({
        ...transactionToEdit,
        ...payload,
      });
    } else {
      addTransaction(payload);
    }

    onClose();
  };

  const handleCalendarExportNow = () => {
    const num = parseFloat(amount) || 0;
    openGoogleCalendarReminder({
      title: description || 'Subscrição',
      amount: num,
      currency: profile.currency,
      renewalDate: renewalDate || date,
      frequency,
      notes,
      category,
      paymentMethod,
    });
  };

  return (
    <div className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/80 p-4 backdrop-blur-md animate-fadeIn">
      <div className="w-full max-w-lg rounded-3xl border border-cyan-500/30 bg-[#0c1427] p-5 sm:p-6 shadow-2xl text-slate-100 max-h-[92vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <div>
            <h2 className="text-lg font-bold text-white">
              {transactionToEdit ? 'Editar Registo' : 'Novo Registo Financeiro'}
            </h2>
            <p className="text-xs text-slate-400">
              {transactionToEdit
                ? 'Atualize os dados, categoria e origem dos fundos'
                : 'Registe entradas ou despesas com separação estrita Digital vs. Físico'}
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded-xl p-2 text-slate-400 hover:bg-slate-800 hover:text-white transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {/* Type Selector (Receita / Despesa) */}
          <div className="grid grid-cols-2 gap-2 rounded-2xl bg-slate-900/90 p-1.5 border border-slate-800">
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
                setExpenseOrigin('Dinheiro Digital');
                setPaymentMethod('Cartão MB / Débito');
              }}
              className={`flex items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-bold transition-all min-h-[44px] touch-manipulation ${
                type === 'expense'
                  ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40 shadow-md shadow-rose-500/10'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <ArrowDownRight className="w-4 h-4 text-rose-400" />
              Despesa / Saída
            </button>
            <button
              type="button"
              onClick={() => {
                setType('income');
                setIncomeOrigin('Fonte de Rendimento Mensal');
                setCategory('Fonte de Rendimento Mensal');
                setPaymentMethod('Transferência Bancária');
              }}
              className={`flex items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-bold transition-all min-h-[44px] touch-manipulation ${
                type === 'income'
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 shadow-md shadow-emerald-500/10'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <ArrowUpRight className="w-4 h-4 text-emerald-400" />
              Receita / Entrada
            </button>
          </div>

          {/* Amount & Date */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-slate-400">Montante ({profile.currency})</label>
              <div className="relative mt-1.5">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-bold text-slate-400">
                  {profile.currency === 'EUR' ? '€' : '$'}
                </span>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="w-full rounded-2xl bg-slate-900 border border-slate-700 pl-8 pr-4 py-2.5 text-base font-mono-numeric font-bold text-white focus:border-cyan-400 focus:outline-none min-h-[44px]"
                  placeholder="0.00"
                  required
                  autoFocus
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-medium text-slate-400">Data do Registo</label>
              <div className="relative mt-1.5">
                <Calendar className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full rounded-2xl bg-slate-900 border border-slate-700 pl-10 pr-4 py-2.5 text-xs text-white focus:border-cyan-400 focus:outline-none min-h-[44px]"
                  required
                />
              </div>
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="text-xs font-medium text-slate-400">Descrição / Título</label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="mt-1.5 w-full rounded-2xl bg-slate-900 border border-slate-700 px-4 py-2.5 text-sm text-white focus:border-cyan-400 focus:outline-none min-h-[44px]"
              placeholder={
                type === 'income'
                  ? 'Ex: Salário Mensal, Projeto Freelance, Depósito...'
                  : 'Ex: Supermercado Continente, Subscrição Netflix, Café...'
              }
              required
            />
          </div>

          {/* ORIGEM DE FUNDOS (OBRIGATÓRIA) */}
          {type === 'income' ? (
            <div className="rounded-2xl bg-slate-900/90 border border-emerald-500/25 p-3.5 space-y-2.5">
              <div className="flex items-center justify-between">
                <label className="flex items-center gap-1.5 text-xs font-bold text-emerald-300">
                  <Wallet className="w-3.5 h-3.5 text-emerald-400" />
                  Origem dos Fundos (Obrigatório)
                </label>
                <span className="text-[10px] text-slate-400">3 Origens Exatas</span>
              </div>

              <div className="grid grid-cols-1 gap-2">
                {DEFAULT_INCOME_ORIGINS.map((origin) => {
                  const selected = incomeOrigin === origin;
                  const isFisico = origin === 'Dinheiro Guardado (Físico)';
                  const isMensal = origin === 'Fonte de Rendimento Mensal';

                  return (
                    <button
                      key={origin}
                      type="button"
                      onClick={() => handleSelectIncomeOrigin(origin)}
                      className={`flex items-center justify-between rounded-xl px-3.5 py-2.5 min-h-[44px] text-left border transition active:scale-[0.99] touch-manipulation ${
                        selected
                          ? isFisico
                            ? 'bg-amber-500/20 border-amber-500/50 text-amber-200 shadow-sm'
                            : isMensal
                            ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-200 shadow-sm'
                            : 'bg-cyan-500/20 border-cyan-500/50 text-cyan-200 shadow-sm'
                          : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:text-white hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        {isFisico ? (
                          <Coins className={`w-4 h-4 shrink-0 ${selected ? 'text-amber-400' : 'text-slate-500'}`} />
                        ) : isMensal ? (
                          <TrendingUp className={`w-4 h-4 shrink-0 ${selected ? 'text-emerald-400' : 'text-slate-500'}`} />
                        ) : (
                          <Wallet className={`w-4 h-4 shrink-0 ${selected ? 'text-cyan-400' : 'text-slate-500'}`} />
                        )}
                        <div>
                          <div className="text-xs font-bold">{origin}</div>
                          <div className="text-[10px] opacity-80">
                            {isMensal
                              ? 'Soma ao Saldo Digital e contabiliza no orçamento/rendimento mensal'
                              : isFisico
                              ? 'Soma diretamente ao Saldo Físico / Cofre'
                              : 'Soma diretamente ao Saldo Digital'}
                          </div>
                        </div>
                      </div>
                      <div
                        className={`h-4 w-4 rounded-full border flex items-center justify-center shrink-0 ${
                          selected
                            ? isFisico
                              ? 'border-amber-400 bg-amber-400'
                              : isMensal
                              ? 'border-emerald-400 bg-emerald-400'
                              : 'border-cyan-400 bg-cyan-400'
                            : 'border-slate-600'
                        }`}
                      >
                        {selected && <div className="h-1.5 w-1.5 rounded-full bg-slate-950" />}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="rounded-2xl bg-slate-900/90 border border-rose-500/25 p-3.5 space-y-2.5">
              <div className="flex items-center justify-between">
                <label className="flex items-center gap-1.5 text-xs font-bold text-rose-300">
                  <Wallet className="w-3.5 h-3.5 text-rose-400" />
                  Origem do Fundo (Obrigatório)
                </label>
                <span className="text-[10px] text-slate-400">Separação Digital vs. Físico</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {DEFAULT_EXPENSE_ORIGINS.map((origin) => {
                  const selected = expenseOrigin === origin;
                  const isFisico = origin === 'Dinheiro Físico (Guardado)';

                  return (
                    <button
                      key={origin}
                      type="button"
                      onClick={() => handleSelectExpenseOrigin(origin)}
                      className={`flex items-center justify-between gap-2 rounded-xl px-3.5 py-2.5 min-h-[44px] text-left border transition active:scale-[0.99] touch-manipulation ${
                        selected
                          ? isFisico
                            ? 'bg-amber-500/20 border-amber-500/50 text-amber-200 shadow-sm'
                            : 'bg-cyan-500/20 border-cyan-500/50 text-cyan-200 shadow-sm'
                          : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:text-white hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        {isFisico ? (
                          <Coins className={`w-4 h-4 shrink-0 ${selected ? 'text-amber-400' : 'text-slate-500'}`} />
                        ) : (
                          <Wallet className={`w-4 h-4 shrink-0 ${selected ? 'text-cyan-400' : 'text-slate-500'}`} />
                        )}
                        <div>
                          <div className="text-xs font-bold leading-tight">{origin}</div>
                          <div className="text-[10px] opacity-80">
                            {isFisico ? 'Desconta no Saldo Físico' : 'Desconta no Saldo Digital'}
                          </div>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Category & Payment Method */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {/* Free Category Input */}
            <div>
              <label className="flex items-center gap-1.5 text-xs font-medium text-slate-400">
                <Tag className="w-3.5 h-3.5 text-cyan-400" />
                {type === 'income' ? 'Etiqueta / Categoria (Opcional)' : 'Categoria da Despesa'}
              </label>

              {type === 'expense' && (
                <div className="mt-1.5 flex flex-wrap gap-1">
                  {EXPENSE_CATEGORY_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setCategory(preset)}
                      className={`text-[10px] font-semibold px-2 py-0.5 rounded-lg border transition touch-manipulation ${
                        category === preset
                          ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40'
                          : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-white'
                      }`}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              )}

              <input
                type="text"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder={
                  type === 'income'
                    ? 'Ex: Salário, Freelance, Venda...'
                    : 'Ex: Despesas recorrentes, Subscrição...'
                }
                className="mt-1.5 w-full rounded-2xl bg-slate-900 border border-slate-700 px-3.5 py-2.5 text-xs text-white focus:border-cyan-400 focus:outline-none min-h-[44px]"
                required
              />
            </div>

            {/* Payment Method */}
            <div>
              <label className="flex items-center gap-1.5 text-xs font-medium text-slate-400">
                <CreditCard className="w-3.5 h-3.5 text-cyan-400" />
                Método de {type === 'income' ? 'Recebimento' : 'Pagamento'}
              </label>

              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                className="mt-1.5 w-full rounded-2xl bg-slate-900 border border-slate-700 px-3 py-2.5 text-xs text-white focus:border-cyan-400 focus:outline-none min-h-[44px]"
              >
                {type === 'income'
                  ? INCOME_PAYMENT_METHODS.map((pm) => (
                      <option key={pm} value={pm}>
                        {pm}
                      </option>
                    ))
                  : EXPENSE_PAYMENT_METHODS.map((pm) => (
                      <option key={pm} value={pm}>
                        {pm}
                      </option>
                    ))}
              </select>
            </div>
          </div>

          {/* SUBSCRIPTION / RECURRING TOGGLE & CALENDAR SETTINGS */}
          <div className="rounded-2xl bg-slate-900/80 p-4 border border-slate-800 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-cyan-400" />
                <div>
                  <span className="text-xs font-bold text-white">Despesa Recorrente / Subscrição</span>
                  <p className="text-[10px] text-slate-400">Ative para gerir renovações e lembretes</p>
                </div>
              </div>
              <input
                type="checkbox"
                checked={isRecurring}
                onChange={(e) => setIsRecurring(e.target.checked)}
                className="h-5 w-5 rounded-lg border-slate-700 bg-slate-950 text-cyan-500 focus:ring-cyan-400 accent-cyan-400 cursor-pointer"
              />
            </div>

            {isRecurring && (
              <div className="space-y-3 pt-3 border-t border-slate-800/80 animate-fadeIn">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] font-medium text-slate-400">Próxima Data de Renovação</label>
                    <input
                      type="date"
                      value={renewalDate}
                      onChange={(e) => setRenewalDate(e.target.value)}
                      className="mt-1 w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-xs text-white focus:border-cyan-400 focus:outline-none min-h-[40px]"
                    />
                  </div>

                  <div>
                    <label className="text-[11px] font-medium text-slate-400">Frequência</label>
                    <select
                      value={frequency}
                      onChange={(e: any) => setFrequency(e.target.value)}
                      className="mt-1 w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-xs text-white focus:border-cyan-400 focus:outline-none min-h-[40px]"
                    >
                      <option value="monthly">Mensal</option>
                      <option value="yearly">Anual</option>
                      <option value="quarterly">Trimestral</option>
                      <option value="weekly">Semanal</option>
                    </select>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-1">
                  <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                    <Bell className="w-3.5 h-3.5 text-amber-400" />
                    <span>Lembrar com {reminderDaysBefore} dias de antecedência</span>
                  </div>
                  <button
                    type="button"
                    onClick={handleCalendarExportNow}
                    className="flex items-center gap-1.5 rounded-xl border border-blue-500/30 bg-blue-950/40 px-3 py-1.5 min-h-[38px] text-xs font-semibold text-blue-200 hover:bg-blue-900/50 transition shadow-sm touch-manipulation active:scale-95"
                  >
                    <CalendarPlus className="w-3.5 h-3.5 text-cyan-300" />
                    <span>📅 Adicionar ao Google Calendar</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          <div>
            <label className="flex items-center gap-1.5 text-xs font-medium text-slate-400">
              <FileText className="w-3.5 h-3.5 text-slate-400" />
              Notas Adicionais (Opcional)
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="mt-1.5 w-full rounded-2xl bg-slate-900 border border-slate-700 px-4 py-2.5 text-xs text-white focus:border-cyan-400 focus:outline-none min-h-[44px]"
              placeholder="Ex: Renovação automática no cartão MB, login partilhado..."
            />
          </div>

          <div className="mt-6 flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-2xl border border-slate-700 px-5 py-2.5 min-h-[44px] text-xs font-medium text-slate-300 hover:bg-slate-800 transition touch-manipulation"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="rounded-2xl bg-gradient-to-r from-cyan-500 to-blue-600 px-6 py-2.5 min-h-[44px] text-xs font-bold text-white shadow-lg shadow-cyan-500/25 hover:from-cyan-400 hover:to-blue-500 transition active:scale-95 touch-manipulation"
            >
              {transactionToEdit ? 'Atualizar Registo' : 'Guardar Registo'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
