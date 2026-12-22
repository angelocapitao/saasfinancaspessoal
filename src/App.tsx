import React, { useState, useMemo } from 'react';
import { FinanceProvider, useFinance } from './context/FinanceContext';
import { Header } from './components/Header';
import { Navigation, ActiveTab } from './components/Navigation';
import { MetricCards } from './components/MetricCards';
import { SalvaguardaGlobalBanner } from './components/SalvaguardaGlobalBanner';
import { SmartPurchasingAdvisor } from './components/SmartPurchasingAdvisor';
import { QuickAddBar } from './components/QuickAddBar';
import { InteractiveCharts } from './components/InteractiveCharts';
import { TransactionsTable } from './components/TransactionsTable';
import { GoalsSection } from './components/GoalsSection';
import { SubscriptionsManager } from './components/SubscriptionsManager';
import { JurosAccountManager } from './components/JurosAccountManager';
import { MetaPoupancaManager } from './components/MetaPoupancaManager';
import { SubscricaoSimuladorManager } from './components/SubscricaoSimuladorManager';
import { FreelancerHub } from './components/FreelancerHub';
import { EnvelopesAnuaisManager } from './components/EnvelopesAnuaisManager';
import { SimulatorsHub } from './components/SimulatorsHub';
import { SettingsAndDiagnostics } from './components/SettingsAndDiagnostics';
import { OfflineIndicator } from './components/OfflineIndicator';
import { AuthModal } from './components/modals/AuthModal';
import { Bell, CalendarPlus, ArrowRight, Cloud, LogIn } from 'lucide-react';
import { openGoogleCalendarReminder } from './lib/calendar';

const MainContent: React.FC = () => {
  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard');
  const [showAuthModal, setShowAuthModal] = useState(false);
  const { transactions, profile, isAuthenticated, activeUserEmail, jurosDia1Pending } = useFinance();

  // Calculate urgent renewals <= 7 days
  const urgentRenewals = useMemo(() => {
    const now = new Date();
    now.setHours(0, 0, 0, 0);

    return transactions
      .filter((tx) => (tx.isRecurring || tx.category === 'Subscrições & Tecnologia' || tx.category === 'Domínios & Servidores') && tx.renewalDate)
      .map((tx) => {
        const renewal = new Date(tx.renewalDate!);
        renewal.setHours(0, 0, 0, 0);
        const diffDays = Math.ceil((renewal.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
        return { ...tx, diffDays };
      })
      .filter((tx) => tx.diffDays >= 0 && tx.diffDays <= 7)
      .sort((a, b) => a.diffDays - b.diffDays);
  }, [transactions]);

  const handleCalendarClick = (tx: any) => {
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
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#070b14] text-slate-100">
      <Header />
      <Navigation
        activeTab={activeTab}
        onTabChange={setActiveTab}
        urgentCount={urgentRenewals.length}
        jurosDia1Pending={jurosDia1Pending}
      />

      <main className="flex-1 mx-auto w-full max-w-7xl px-3.5 sm:px-6 py-4 sm:py-6 pb-28 sm:pb-10 space-y-6">
        {/* UNAUTHENTICATED FRIENDLY CLOUD NOTICE */}
        {!isAuthenticated && (
          <div className="rounded-3xl border border-cyan-500/30 bg-gradient-to-r from-cyan-950/40 via-blue-950/30 to-slate-900/60 p-4 sm:p-5 shadow-xl backdrop-blur-md">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-cyan-500/20 border border-cyan-500/40 text-cyan-400 shrink-0">
                  <Cloud className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="rounded-md bg-cyan-500/20 px-2 py-0.5 text-[10px] font-bold text-cyan-300 border border-cyan-500/30">
                      SINCRONIZAÇÃO EM TEMPO REAL
                    </span>
                    <h3 className="text-sm font-bold text-white">
                      Inicia sessão na Área Pessoal para começares a registar as tuas finanças na nuvem.
                    </h3>
                  </div>
                  <p className="mt-1 text-xs text-slate-300 leading-relaxed">
                    Podes editar todos os campos e saldos livremente. Ao autenticares-te com a tua conta Puter, os teus dados ficam protegidos na tua conta (User-Pays descentralizado) e acessíveis em qualquer dispositivo.
                  </p>
                </div>
              </div>

              <button
                onClick={() => setShowAuthModal(true)}
                className="flex items-center gap-2 rounded-2xl bg-gradient-to-r from-cyan-500 to-blue-600 px-5 py-2.5 text-xs font-bold text-white shadow-lg shadow-cyan-500/25 hover:from-cyan-400 hover:to-blue-500 transition active:scale-95 shrink-0"
              >
                <LogIn className="w-4 h-4" />
                <span>Entrar / Criar Conta</span>
              </button>
            </div>
          </div>
        )}

        {/* DASHBOARD TAB */}
        {activeTab === 'dashboard' && (
          <div className="space-y-6 animate-fadeIn">
            {/* URGENT SUBSCRIPTION RENEWAL HIGHLIGHT (IF ANY <= 7 DAYS) */}
            {urgentRenewals.length > 0 && (
              <div className="rounded-3xl border border-amber-500/40 bg-gradient-to-r from-amber-950/40 via-amber-900/20 to-slate-900/60 p-4 shadow-xl backdrop-blur-md">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500/20 border border-amber-500/40 text-amber-400 shrink-0">
                      <Bell className="w-4 h-4 animate-bounce" />
                    </div>
                    <div className="text-xs">
                      <span className="font-bold text-white">
                        Radar de Renovação ({urgentRenewals.length}{' '}
                        {urgentRenewals.length === 1 ? 'subscrição' : 'subscrições'} a vencer):
                      </span>
                      <span className="text-slate-300 ml-1">
                        {urgentRenewals[0].description} renova{' '}
                        {urgentRenewals[0].diffDays === 0
                          ? 'hoje!'
                          : `em ${urgentRenewals[0].diffDays} dias.`}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleCalendarClick(urgentRenewals[0])}
                      className="flex items-center gap-1.5 rounded-xl bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-500 transition shadow-sm"
                    >
                      <CalendarPlus className="w-3.5 h-3.5 text-cyan-300" />
                      <span>📅 Lembrete Google</span>
                    </button>
                    <button
                      onClick={() => setActiveTab('subscriptions')}
                      className="flex items-center gap-1 text-xs text-amber-300 hover:underline px-2"
                    >
                      <span>Ver todas</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* 1. TOP METRIC CARDS (Saldo Digital, Saldo Físico, Salvaguarda, Meta Real) */}
            <MetricCards />

            {/* 2. REPOSICIONAMENTO DA SALVAGUARDA: DIRECTAMENTE ABAIXO DOS CARTÕES PRINCIPAIS */}
            <SalvaguardaGlobalBanner />

            {/* 3. FERRAMENTAS INTELIGENTES SEM MATEMÁTICA: "POSSO COMPRAR?" & "TEST-DRIVE DE EQUIPAMENTO" */}
            <SmartPurchasingAdvisor />

            {/* 4. REGISTO RÁPIDO DIRETO: CONTAS & ORIGENS */}
            <QuickAddBar />

            {/* 5. ANÁLISE E FLUXO FINANCEIRO (GRÁFICOS) */}
            <InteractiveCharts />

            {/* 6. HISTÓRICO DE TRANSAÇÕES NO PAINEL PRINCIPAL (COM EDITAR E APAGAR) */}
            <div className="space-y-3">
              <div className="flex items-center justify-between px-1">
                <div>
                  <h2 className="text-base font-bold text-white">Histórico de Transações</h2>
                  <p className="text-xs text-slate-400">
                    Registo em tempo real com edição, eliminação imediata e sincronização automática
                  </p>
                </div>
              </div>
              <TransactionsTable />
            </div>

            {/* 7. METAS & OBJETIVOS GERAIS */}
            <GoalsSection />
          </div>
        )}

        {/* TRANSACTIONS TAB */}
        {activeTab === 'transactions' && (
          <div className="space-y-6 animate-fadeIn">
            <TransactionsTable />
          </div>
        )}

        {/* SUBSCRIPTIONS & CALENDAR REMINDERS TAB */}
        {activeTab === 'subscriptions' && (
          <div className="space-y-6 animate-fadeIn">
            <SubscriptionsManager />
          </div>
        )}

        {/* CONTA REMUNERADA & JUROS (2,75%) TAB */}
        {activeTab === 'juros' && (
          <div className="space-y-6 animate-fadeIn">
            <JurosAccountManager />
          </div>
        )}

        {/* META & POUPANÇA REAL (SEM PERCENTAGENS) TAB */}
        {activeTab === 'meta_poupanca' && (
          <div className="space-y-6 animate-fadeIn">
            <MetaPoupancaManager />
          </div>
        )}

        {/* SIMULADOR DE SUBSCRIÇÕES (100% ISOLADO) TAB */}
        {activeTab === 'simulador_subscricoes' && (
          <div className="space-y-6 animate-fadeIn">
            <SubscricaoSimuladorManager />
          </div>
        )}

        {/* FREELANCER, SERVIÇOS & RECIBOS TAB */}
        {activeTab === 'freelance' && (
          <div className="space-y-6 animate-fadeIn">
            <FreelancerHub />
          </div>
        )}

        {/* ENVELOPES DE PLANOS ANUAIS (DUPLO BOLSO - SEM PERCENTAGENS) TAB */}
        {activeTab === 'envelopes_anuais' && (
          <div className="space-y-6 animate-fadeIn">
            <EnvelopesAnuaisManager />
          </div>
        )}

        {/* GOALS & SALVAGUARDA TAB */}
        {activeTab === 'goals' && (
          <div className="space-y-6 animate-fadeIn">
            <SalvaguardaGlobalBanner />
            <GoalsSection />
          </div>
        )}

        {/* PROJECTIONS & SIMULATOR TAB */}
        {activeTab === 'projections' && (
          <div className="space-y-6 animate-fadeIn">
            <SimulatorsHub />
          </div>
        )}

        {/* SETTINGS & PUTER DIAGNOSTICS TAB */}
        {activeTab === 'settings' && (
          <div className="space-y-6 animate-fadeIn">
            <SettingsAndDiagnostics />
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-900 bg-[#060a12] py-6 text-center text-xs text-slate-500">
        <div className="mx-auto max-w-7xl px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="font-bold text-slate-400">Sasfinanças</span>
            <span>—</span>
            <span>Gestão Financeira Pessoal, Salvaguarda, Setup & DigitalAngelo</span>
          </div>
          <div className="flex items-center gap-4 text-slate-400">
            <span>{isAuthenticated ? `Sessão ativa: ${activeUserEmail}` : 'Modo Convidado'}</span>
            <span>•</span>
            <span>PWA Instalável</span>
          </div>
        </div>
      </footer>

      {/* Offline Status */}
      <OfflineIndicator />

      {/* Global Auth Modal */}
      <AuthModal isOpen={showAuthModal} onClose={() => setShowAuthModal(false)} />
    </div>
  );
};

export default function App() {
  return (
    <FinanceProvider>
      <MainContent />
    </FinanceProvider>
  );
}
