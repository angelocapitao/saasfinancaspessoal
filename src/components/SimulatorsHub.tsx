import React, { useState, memo, useEffect } from 'react';
import { ShoppingBag, TrendingUp, Sparkles, Layers } from 'lucide-react';
import { AcquisitionsSimulator } from './AcquisitionsSimulator';
import { WealthSimulator } from './WealthSimulator';

export type SimulatorSubTab = 'acquisitions' | 'wealth' | 'both';

const STORAGE_KEY = 'sasfinancas_active_simulator_tab_v1';

export const SimulatorsHubComponent: React.FC = () => {
  const [subTab, setSubTab] = useState<SimulatorSubTab>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved === 'acquisitions' || saved === 'wealth' || saved === 'both') {
        return saved;
      }
    } catch {}
    return 'acquisitions'; // Default to the newly requested acquisitions simulator
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, subTab);
    } catch {}
  }, [subTab]);

  return (
    <div className="space-y-6 transform-gpu animate-fadeIn">
      {/* Top Segmented Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-3xl glass-panel p-2.5 sm:p-3 border-cyan-500/20">
        <div className="flex items-center gap-2 px-2 py-1">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-400">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-xs sm:text-sm font-bold text-white">Centro de Simulação & Projeções</h3>
            <p className="text-[10px] text-slate-400">Escolha o modelo de planeamento financeiro</p>
          </div>
        </div>

        {/* Tab Buttons */}
        <div className="flex items-center gap-1.5 rounded-2xl bg-slate-900/90 p-1 border border-slate-800 overflow-x-auto no-scrollbar">
          <button
            type="button"
            onClick={() => setSubTab('acquisitions')}
            className={`flex items-center gap-2 rounded-xl px-3.5 py-2 min-h-[40px] text-xs font-bold transition active:scale-95 touch-manipulation whitespace-nowrap ${
              subTab === 'acquisitions'
                ? 'bg-gradient-to-r from-cyan-500 to-blue-600 text-white shadow-md shadow-cyan-500/25'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
            }`}
          >
            <ShoppingBag className="w-4 h-4" />
            <span>Simulador de Aquisições (2 Tranches)</span>
          </button>

          <button
            type="button"
            onClick={() => setSubTab('wealth')}
            className={`flex items-center gap-2 rounded-xl px-3.5 py-2 min-h-[40px] text-xs font-bold transition active:scale-95 touch-manipulation whitespace-nowrap ${
              subTab === 'wealth'
                ? 'bg-gradient-to-r from-cyan-500 to-blue-600 text-white shadow-md shadow-cyan-500/25'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
            }`}
          >
            <TrendingUp className="w-4 h-4" />
            <span>Longo Prazo (Juros Compostos)</span>
          </button>

          <button
            type="button"
            onClick={() => setSubTab('both')}
            className={`hidden lg:flex items-center gap-1.5 rounded-xl px-3 py-2 min-h-[40px] text-xs font-semibold transition active:scale-95 touch-manipulation ${
              subTab === 'both'
                ? 'bg-slate-700 text-white shadow-sm'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
            }`}
            title="Ver ambos os simuladores lado a lado"
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Ver Ambos</span>
          </button>
        </div>
      </div>

      {/* Simulator Content Display */}
      {subTab === 'acquisitions' && <AcquisitionsSimulator />}

      {subTab === 'wealth' && <WealthSimulator />}

      {subTab === 'both' && (
        <div className="space-y-8 animate-fadeIn">
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-cyan-500/20 text-cyan-300 text-xs font-bold border border-cyan-500/30">
                1
              </span>
              <h3 className="text-sm font-bold text-white">Simulador de Aquisições (2 Tranches)</h3>
            </div>
            <AcquisitionsSimulator />
          </div>

          <div className="space-y-3 pt-6 border-t border-slate-800">
            <div className="flex items-center gap-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-blue-500/20 text-blue-300 text-xs font-bold border border-blue-500/30">
                2
              </span>
              <h3 className="text-sm font-bold text-white">Simulador de Longo Prazo (Juros Compostos)</h3>
            </div>
            <WealthSimulator />
          </div>
        </div>
      )}
    </div>
  );
};

export const SimulatorsHub = memo(SimulatorsHubComponent);
