import React, { useState } from 'react';
import { X, Sparkles, CheckCircle2, AlertCircle, ShieldCheck, LogIn, ExternalLink } from 'lucide-react';
import { useFinance } from '../../context/FinanceContext';
import { formatPuterAuthError } from '../../lib/puterClient';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialMode?: 'login' | 'register';
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
}) => {
  const { checkCloudAuth } = useFinance();
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const handlePuterLogin = () => {
    const puterAuth = window.puter?.auth;
    if (!puterAuth || typeof puterAuth.signIn !== 'function') {
      const msg =
        'O script do Puter.js (https://js.puter.com/v2/) não carregou no navegador. Verifique a ligação à Internet ou bloqueadores de scripts e recarregue a página.';
      console.error('[Puter Auth Error] SDK missing:', { puter: window.puter });
      setErrorMsg(msg);
      return;
    }

    // Invocação imediata e síncrona no clique para preservar a permissão de gesto do utilizador
    let signInPromise: Promise<any>;
    try {
      signInPromise = window.puter!.auth.signIn();
    } catch (syncErr: any) {
      console.error('[Puter Auth Error]', syncErr);
      setErrorMsg(formatPuterAuthError(syncErr));
      setLoading(false);
      return;
    }

    setErrorMsg(null);
    setSuccessMsg(null);
    setLoading(true);

    Promise.resolve(signInPromise)
      .then(async (user) => {
        if (user) {
          const username = user.username || user.email || 'Utilizador';
          setSuccessMsg(`Sessão iniciada com sucesso como @${username}!`);
          await checkCloudAuth();
          setTimeout(() => {
            onClose();
          }, 1000);
        } else {
          setErrorMsg('A autenticação Puter não devolveu um utilizador (janela fechada ou cancelada).');
        }
      })
      .catch((err: any) => {
        console.error('[Puter Auth Error]', err);
        setErrorMsg(formatPuterAuthError(err));
      })
      .finally(() => {
        setLoading(false);
      });
  };

  return (
    <div className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/80 p-4 backdrop-blur-md animate-fadeIn">
      <div className="w-full max-w-md rounded-3xl border border-cyan-500/30 bg-[#0c1427] p-6 shadow-2xl text-slate-100 relative">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-tr from-cyan-400 to-blue-600 text-slate-950 font-black shadow-md shadow-cyan-500/30">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">Autenticação Puter.js</h2>
              <p className="text-xs text-slate-400">Sasfinanças • Modelo Descentralizado User-Pays</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-xl p-2 text-slate-400 hover:bg-slate-800 hover:text-white transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Informative card about Puter User-Pays model */}
        <div className="mt-5 rounded-2xl bg-cyan-950/30 border border-cyan-500/30 p-4">
          <div className="flex items-start gap-3">
            <ShieldCheck className="w-5 h-5 text-cyan-400 shrink-0 mt-0.5" />
            <div className="text-xs space-y-1.5">
              <p className="font-bold text-white">Armazenamento Pessoal Descentralizado</p>
              <p className="text-slate-300 leading-relaxed">
                Ao autenticares-te com a tua conta Puter, os teus dados financeiros ficam gravados de forma segura e privada no teu próprio Key-Value Store descentralizado (User-Pays).
              </p>
            </div>
          </div>
        </div>

        {/* Feedback alerts */}
        {errorMsg && (
          <div className="mt-4 flex items-start gap-2.5 rounded-2xl bg-rose-950/40 border border-rose-500/40 p-3 text-xs text-rose-300 animate-fadeIn">
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        {successMsg && (
          <div className="mt-4 flex items-center gap-2.5 rounded-2xl bg-emerald-950/40 border border-emerald-500/40 p-3 text-xs text-emerald-300 animate-fadeIn">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        {/* Primary Action Button */}
        <div className="mt-6 space-y-3">
          <button
            type="button"
            onClick={handlePuterLogin}
            disabled={loading}
            className="w-full flex items-center justify-center gap-2.5 rounded-2xl bg-gradient-to-r from-cyan-500 to-blue-600 py-3.5 px-4 text-xs font-extrabold text-white shadow-lg shadow-cyan-500/25 hover:from-cyan-400 hover:to-blue-500 transition active:scale-95 disabled:opacity-50 min-h-[48px]"
          >
            <LogIn className="w-4 h-4" />
            <span>{loading ? 'A abrir janela Puter...' : 'Iniciar Sessão com Puter.js'}</span>
          </button>

          <p className="text-center text-[11px] text-slate-400 flex items-center justify-center gap-1">
            <span>Sem palavras-passe partilhadas</span>
            <span>•</span>
            <a
              href="https://puter.com"
              target="_blank"
              rel="noopener noreferrer"
              className="text-cyan-400 hover:underline inline-flex items-center gap-0.5"
            >
              puter.com <ExternalLink className="w-3 h-3" />
            </a>
          </p>
        </div>
      </div>
    </div>
  );
};
