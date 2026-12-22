import { Transaction, CurrencyCode } from '../types/finance';
import { formatCurrency } from './storage';

export interface CalendarEventOptions {
  title: string;
  amount: number;
  currency: CurrencyCode;
  renewalDate: string; // YYYY-MM-DD
  frequency?: 'monthly' | 'yearly' | 'quarterly' | 'weekly';
  notes?: string;
  category?: string;
  paymentMethod?: string;
}

export const generateGoogleCalendarUrl = (options: CalendarEventOptions): string => {
  const {
    title,
    amount,
    currency,
    renewalDate,
    frequency = 'monthly',
    notes,
    category = 'Subscrições & Tecnologia',
    paymentMethod = 'Débito Direto',
  } = options;

  // Format date to YYYYMMDD
  const rawDate = renewalDate ? renewalDate.replace(/-/g, '') : new Date().toISOString().split('T')[0].replace(/-/g, '');
  const startDate = `${rawDate}T090000Z`;
  const endDate = `${rawDate}T100000Z`;

  const eventTitle = `[Sasfinanças] Renovação: ${title} (${formatCurrency(amount, currency)})`;

  const details = [
    `🔔 Lembrete de Pagamento Sasfinanças`,
    `----------------------------------------`,
    `• Serviço / Despesa: ${title}`,
    `• Montante: ${formatCurrency(amount, currency)}`,
    `• Categoria: ${category}`,
    `• Método de Pagamento: ${paymentMethod}`,
    `• Frequência: ${
      frequency === 'monthly'
        ? 'Mensal'
        : frequency === 'yearly'
        ? 'Anual'
        : frequency === 'quarterly'
        ? 'Trimestral'
        : 'Semanal'
    }`,
    notes ? `• Notas: ${notes}` : '',
    ``,
    `Criado automaticamente através do Sasfinanças - Gestão Financeira Pessoal.`,
  ]
    .filter(Boolean)
    .join('\n');

  // Recurrence rule
  let rrule = '';
  if (frequency === 'monthly') {
    rrule = 'RRULE:FREQ=MONTHLY';
  } else if (frequency === 'yearly') {
    rrule = 'RRULE:FREQ=YEARLY';
  } else if (frequency === 'quarterly') {
    rrule = 'RRULE:FREQ=MONTHLY;INTERVAL=3';
  } else if (frequency === 'weekly') {
    rrule = 'RRULE:FREQ=WEEKLY';
  }

  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: eventTitle,
    dates: `${startDate}/${endDate}`,
    details: details,
    location: 'Sasfinanças Gestão Financeira',
  });

  if (rrule) {
    params.append('recur', rrule);
  }

  return `https://calendar.google.com/calendar/render?${params.toString()}`;
};

export const openGoogleCalendarReminder = (options: CalendarEventOptions) => {
  const url = generateGoogleCalendarUrl(options);
  window.open(url, '_blank', 'noopener,noreferrer');
};
