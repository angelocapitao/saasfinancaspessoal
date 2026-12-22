import React, { memo } from 'react';
import {
  LayoutDashboard,
  Receipt,
  Target,
  Shield,
  TrendingUp,
  Clock,
  Briefcase,
  Settings,
  Percent,
  Timer,
} from 'lucide-react';

export type ActiveTab =
  | 'dashboard'
  | 'transactions'
  | 'subscriptions'
  | 'juros'
  | 'meta_poupanca'
  | 'simulador_subscricoes'
  | 'freelance'
  | 'goals'
  | 'envelopes_anuais'
  | 'projections'
  | 'settings';

interface NavigationProps {
  activeTab: ActiveTab;
  onTabChange: (tab: ActiveTab) => void;
  urgentCount?: number;
  jurosDia1Pending?: boolean;
}

export const NavigationComponent: React.FC<NavigationProps> = ({
  activeTab,
  onTabChange,
  urgentCount = 0,
  jurosDia1Pending = false,
}) => {
  const tabs = [
    {
      id: 'dashboard' as ActiveTab,
      label: 'Visão Geral',
      shortLabel: 'Painel',
      icon: LayoutDashboard,
      badge: undefined,
    },
    {
      id: 'transactions' as ActiveTab,
      label: 'Transações',
      shortLabel: 'Extrato',
      icon: Receipt,
      badge: undefined,
    },
    {
      id: 'subscriptions' as ActiveTab,
      label: 'Subscrições & Radar',
      shortLabel: 'Assinaturas',
      icon: Clock,
      badge: urgentCount > 0 ? `${urgentCount}` : undefined,
      badgeColor: 'bg-amber-500 text-slate-950',
    },
    {
      id: 'juros' as ActiveTab,
      label: '📈 Juros (2,75%)',
      shortLabel: 'Juros 2,75%',
      icon: Percent,
      badge: undefined,
      hasAlertDot: jurosDia1Pending,
      alertTitle: 'Dia 1 pendente: regista os juros reais deste mês',
    },
    {
      id: 'meta_poupanca' as ActiveTab,
      label: '🎯 Meta & Poupança',
      shortLabel: 'Meta',
      icon: Target,
      badge: undefined,
    },
    {
      id: 'simulador_subscricoes' as ActiveTab,
      label: '⏱️ Simulador de Subscrições',
      shortLabel: 'Sim. Sub.',
      icon: Timer,
      badge: undefined,
    },
    {
      id: 'freelance' as ActiveTab,
      label: 'Serviços & Recibos',
      shortLabel: 'Serviços',
      icon: Briefcase,
      badge: undefined,
    },
    {
      id: 'envelopes_anuais' as ActiveTab,
      label: '🛡️ Envelopes Anuais',
      shortLabel: 'Envelopes',
      icon: Shield,
      badge: undefined,
    },
    {
      id: 'goals' as ActiveTab,
      label: 'Metas & Salvaguarda',
      shortLabel: 'Metas',
      icon: Target,
      badge: undefined,
    },
    {
      id: 'projections' as ActiveTab,
      label: 'Simuladores',
      shortLabel: 'Simuladores',
      icon: TrendingUp,
      badge: undefined,
    },
    {
      id: 'settings' as ActiveTab,
      label: 'Definições & Diagnóstico',
      shortLabel: 'Definições',
      icon: Settings,
      badge: undefined,
    },
  ];

  // Key 5 tabs for bottom mobile bar
  const mobilePrimaryTabs = [
    tabs[0], // Visão Geral
    tabs[1], // Transações
    tabs[3], // 📈 Juros (2,75%)
    tabs[4], // 🎯 Meta & Poupança
    tabs[10], // Definições
  ];

  return (
    <>
      {/* 1. TOP HORIZONTAL TAB BAR (DESKTOP & TABLET) */}
      <nav className="relative z-[9999] pointer-events-auto app-nav-interactive border-b border-cyan-500/10 bg-[#070b14]/85 backdrop-blur-md hidden sm:block">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 sm:px-6">
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 py-2.5 w-full">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;

              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onTabChange(tab.id)}
                  className={`relative z-[9999] pointer-events-auto app-nav-tab-btn flex items-center gap-2 rounded-2xl px-3.5 py-2 min-h-[40px] text-xs font-semibold whitespace-nowrap transition-transform active:scale-95 touch-manipulation cursor-pointer ${
                    isActive
                      ? 'bg-gradient-to-r from-cyan-500/15 via-blue-600/15 to-indigo-600/15 text-cyan-300 border border-cyan-500/30 shadow-sm shadow-cyan-500/10'
                      : 'text-slate-400 hover:bg-slate-900/60 hover:text-slate-200 border border-transparent'
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 transition-colors ${
                      isActive ? 'text-cyan-400' : 'text-slate-400'
                    }`}
                  />
                  <span>{tab.label}</span>

                  {tab.hasAlertDot && (
                    <span
                      className="relative flex h-2.5 w-2.5 shrink-0"
                      title={tab.alertTitle}
                    >
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-85" />
                      <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-amber-400 ring-2 ring-amber-400/30" />
                    </span>
                  )}

                  {tab.badge && (
                    <span
                      className={`rounded-full px-1.5 py-0.2 text-[9px] font-bold ${
                        tab.badgeColor || 'bg-cyan-400/20 text-cyan-300'
                      }`}
                    >
                      {tab.badge}
                    </span>
                  )}

                  {isActive && (
                    <span className="pointer-events-none absolute bottom-0 left-1/2 -translate-x-1/2 h-0.5 w-6 rounded-full bg-cyan-400 shadow-sm shadow-cyan-400" />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </nav>

      {/* 2. MOBILE TOP QUICK-SCROLL PILLS (SUB-MENU ON MOBILE) */}
      <div className="sm:hidden relative z-[9999] pointer-events-auto app-nav-interactive border-b border-slate-800/80 bg-[#070b14]/90 px-3 py-2 overflow-x-auto no-scrollbar flex items-center gap-2">
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onTabChange(tab.id)}
              className={`relative z-[9999] pointer-events-auto app-nav-tab-btn rounded-xl px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-transform active:scale-95 touch-manipulation ${
                isActive
                  ? 'bg-cyan-500 text-slate-950 font-bold shadow-md shadow-cyan-500/25'
                  : 'bg-slate-900/80 text-slate-400 border border-slate-800'
              }`}
            >
              {tab.label}
              {tab.hasAlertDot && (
                <span
                  className="ml-1.5 inline-flex relative h-2 w-2 align-middle"
                  title={tab.alertTitle}
                >
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-85" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-400" />
                </span>
              )}
              {tab.badge && (
                <span className="ml-1.5 rounded-full bg-amber-400 text-slate-950 px-1 py-0.2 text-[9px] font-black">
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* 3. NATIVE MOBILE BOTTOM NAVIGATION BAR (FIXED FOR SMARTPHONES) */}
      <div className="sm:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#070b14]/95 backdrop-blur-xl border-t border-cyan-500/20 safe-bottom-nav transform-gpu will-change-transform">
        <div className="grid grid-cols-5 items-center justify-around px-1 py-1">
          {mobilePrimaryTabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;

            return (
              <button
                key={tab.id}
                onClick={() => onTabChange(tab.id)}
                className={`flex flex-col items-center justify-center py-1.5 min-h-[48px] rounded-xl transition-transform active:scale-90 touch-manipulation ${
                  isActive ? 'text-cyan-400 font-bold' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <div className="relative">
                  <Icon className={`w-5 h-5 ${isActive ? 'text-cyan-400' : 'text-slate-400'}`} />
                  {tab.hasAlertDot && !tab.badge && (
                    <span className="absolute -top-0.5 -right-1 flex h-2.5 w-2.5">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-85" />
                      <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-amber-400 ring-1 ring-[#070b14]" />
                    </span>
                  )}
                  {tab.badge && (
                    <span className="absolute -top-1 -right-2 flex h-4 w-4 items-center justify-center rounded-full bg-amber-400 text-[9px] font-black text-slate-950 ring-1 ring-[#070b14]">
                      {tab.badge}
                    </span>
                  )}
                </div>
                <span className="text-[10px] tracking-tight mt-0.5">{tab.shortLabel}</span>
              </button>
            );
          })}
        </div>
      </div>
    </>
  );
};

export const Navigation = memo(NavigationComponent);
