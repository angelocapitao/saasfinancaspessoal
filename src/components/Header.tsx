import React, { useState, memo } from 'react';
import {
  Eye,
  EyeOff,
  Cloud,
  Plus,
} from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import { PWAInstallButton } from './PWAInstallButton';
import { CloudSyncModal } from './modals/CloudSyncModal';
import { ProfileModal } from './modals/ProfileModal';
import { TransactionModal } from './modals/TransactionModal';
import { EditBalanceModal } from './modals/EditBalanceModal';
import { AuthModal } from './modals/AuthModal';

export const HeaderComponent: React.FC = () => {
  const {
    privacyMode,
    togglePrivacyMode,
    isAuthenticated,
    activeUserEmail,
  } = useFinance();

  const [showCloudModal, setShowCloudModal] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [showTxModal, setShowTxModal] = useState(false);
  const [showBalanceModal, setShowBalanceModal] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');

  const handleOpenAuth = (mode: 'login' | 'register') => {
    setAuthMode(mode);
    setShowAuthModal(true);
  };

  return (
    <>
      <header className="relative z-[9999] pointer-events-auto app-nav-interactive border-b border-cyan-500/10 bg-[#070b14]/95 backdrop-blur-xl transition-all safe-top">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-3.5 sm:px-6 py-2.5 sm:py-3">
          {/* Logo & Brand */}
          <div className="flex items-center gap-2.5 sm:gap-3">
            <div className="relative flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-cyan-400 via-blue-600 to-indigo-700 shadow-lg shadow-cyan-500/25 ring-1 ring-cyan-400/40 shrink-0">
              <span className="text-lg sm:text-xl font-black tracking-tight text-white select-none">S</span>
              <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 sm:h-3 sm:w-3 rounded-full bg-cyan-400 ring-2 ring-[#070b14]" />
            </div>

            <div>
              <div className="flex items-center gap-1.5">
                <h1 className="text-base sm:text-xl font-extrabold tracking-tight text-white">
                  Sasfinanças
                </h1>
                <span className="hidden sm:inline-flex rounded-md bg-cyan-500/10 px-2 py-0.5 text-[10px] font-bold text-cyan-400 border border-cyan-500/20">
                  PRO
                </span>
              </div>
              <p className="text-[10px] sm:text-[11px] font-medium text-slate-400 leading-tight">
                Gestão Financeira Pessoal
              </p>
            </div>
          </div>

          {/* Right Action Controls (Touch-Optimized) */}
          <div className="flex items-center gap-1.5 sm:gap-3">
            {/* Dynamic Cloud Sync / User Email Pill */}
            <button
              onClick={() => {
                if (isAuthenticated) {
                  setShowCloudModal(true);
                } else {
                  handleOpenAuth('login');
                }
              }}
              className={`group flex items-center gap-1.5 rounded-full px-2.5 sm:px-3 py-1.5 min-h-[38px] text-xs font-semibold border transition-all active:scale-95 touch-manipulation ${
                isAuthenticated
                  ? 'border-emerald-500/40 bg-emerald-950/40 text-emerald-300 hover:bg-emerald-900/50'
                  : 'border-amber-500/30 bg-amber-950/30 text-amber-300 hover:bg-amber-900/40'
              }`}
              title={
                isAuthenticated
                  ? `Sessão ativa na conta Puter como ${activeUserEmail}`
                  : 'Clique para iniciar sessão com o Puter.js'
              }
            >
              <span
                className={`h-2 w-2 rounded-full shrink-0 ${
                  isAuthenticated
                    ? 'bg-emerald-400 shadow-sm shadow-emerald-400 animate-pulse'
                    : 'bg-amber-400 shadow-sm shadow-amber-400'
                }`}
              />
              <span className="hidden md:inline max-w-[180px] truncate">
                {isAuthenticated
                  ? `Puter.js (${activeUserEmail})`
                  : 'A Ligar / Iniciar Sessão'}
              </span>
              <span className="md:hidden text-[11px]">
                {isAuthenticated ? activeUserEmail?.split('@')[0] : 'Entrar'}
              </span>
              <Cloud className="w-3.5 h-3.5 opacity-70 group-hover:opacity-100 shrink-0" />
            </button>

            {/* Privacy Mode Toggle */}
            <button
              onClick={togglePrivacyMode}
              className={`rounded-2xl border p-2 min-h-[40px] min-w-[40px] flex items-center justify-center text-xs transition-all active:scale-95 touch-manipulation ${
                privacyMode
                  ? 'border-cyan-500/40 bg-cyan-950/40 text-cyan-300'
                  : 'border-slate-800 bg-slate-900/80 text-slate-400 hover:bg-slate-800 hover:text-white'
              }`}
              title={privacyMode ? 'Modo de Privacidade Ativo (Valores Ocultos)' : 'Ocultar Valores'}
            >
              {privacyMode ? <EyeOff className="w-4 h-4 text-cyan-400" /> : <Eye className="w-4 h-4" />}
            </button>

            {/* PWA Install Button */}
            <PWAInstallButton />

            {/* Quick Add Button */}
            <button
              onClick={() => setShowTxModal(true)}
              className="flex items-center justify-center gap-1.5 rounded-2xl bg-gradient-to-r from-cyan-500 to-blue-600 px-3 sm:px-3.5 py-2 min-h-[40px] text-xs font-bold text-white shadow-lg shadow-cyan-500/20 hover:from-cyan-400 hover:to-blue-500 transition active:scale-95 touch-manipulation"
            >
              <Plus className="w-4 h-4" />
              <span className="hidden sm:inline">Registar</span>
            </button>

            {/* User Profile / Auth Action */}
            {isAuthenticated ? (
              <button
                onClick={() => setShowProfileModal(true)}
                className="flex items-center gap-1.5 rounded-2xl border border-slate-800 bg-slate-900/90 p-1.5 min-h-[40px] hover:border-slate-700 hover:bg-slate-800 transition active:scale-95 touch-manipulation"
                title={`Conta: ${activeUserEmail}`}
              >
                <div className="flex h-7 w-7 items-center justify-center rounded-xl bg-gradient-to-tr from-emerald-500 to-cyan-500 text-xs font-bold text-slate-950 shadow-sm">
                  {activeUserEmail?.charAt(0).toUpperCase() || 'U'}
                </div>
              </button>
            ) : null}
          </div>
        </div>
      </header>

      {/* Modals */}
      <CloudSyncModal isOpen={showCloudModal} onClose={() => setShowCloudModal(false)} />
      <ProfileModal isOpen={showProfileModal} onClose={() => setShowProfileModal(false)} />
      <TransactionModal isOpen={showTxModal} onClose={() => setShowTxModal(false)} />
      <EditBalanceModal isOpen={showBalanceModal} onClose={() => setShowBalanceModal(false)} />
      <AuthModal
        isOpen={showAuthModal}
        onClose={() => setShowAuthModal(false)}
        initialMode={authMode}
      />
    </>
  );
};

export const Header = memo(HeaderComponent);
