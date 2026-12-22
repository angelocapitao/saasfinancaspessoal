import React, { useState, useMemo, memo, useRef } from 'react';
import {
  Briefcase,
  Layers,
  FileText,
  CheckCircle2,
  Plus,
  Trash2,
  Edit2,
  FolderDown,
  Sparkles,
  Smartphone,
  AlertCircle,
  TrendingUp,
} from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import { formatCurrency } from '../lib/storage';
import { saveReceiptToPuterFS, listPuterReceipts } from '../lib/puterClient';
import { DigitalAngeloService, ServiceEffortLevel } from '../types/finance';

export const FreelancerHubComponent: React.FC = () => {
  const {
    profile,
    pendingReceivables,
    addPendingReceivable,
    deletePendingReceivable,
    markReceivablePaidWithReceipt,
    services,
    addService,
    updateService,
    deleteService,
    transactions,
    privacyMode,
  } = useFinance();

  // Dynamic Service / Plan modal state
  const [serviceModalOpen, setServiceModalOpen] = useState(false);
  const [editingService, setEditingService] = useState<DigitalAngeloService | null>(null);
  const [svcName, setSvcName] = useState('');
  const [svcPrice, setSvcPrice] = useState('');
  const [svcDesc, setSvcDesc] = useState('');
  const [svcEffort, setSvcEffort] = useState<ServiceEffortLevel>('baixo');

  // New receivable form state
  const [showAddReceivableForm, setShowAddReceivableForm] = useState(false);
  const [clientName, setClientName] = useState('');
  const [serviceDescription, setServiceDescription] = useState('');
  const [selectedServiceId, setSelectedServiceId] = useState(services[0]?.id || '');
  const [amount, setAmount] = useState('');
  const [effortLevel, setEffortLevel] = useState<'rapido' | 'trabalhoso' | 'muito_esforco'>('rapido');
  const [dueDate, setDueDate] = useState('');
  const [proposalFile, setProposalFile] = useState<File | null>(null);

  // Puter.fs export & file upload status
  const [isExporting, setIsExporting] = useState(false);
  const [exportNotice, setExportNotice] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [activeReceivableForProof, setActiveReceivableForProof] = useState<string | null>(null);

  // Open Service Modal
  const handleOpenAddService = () => {
    setEditingService(null);
    setSvcName('');
    setSvcPrice('');
    setSvcDesc('');
    setSvcEffort('baixo');
    setServiceModalOpen(true);
  };

  const handleOpenEditService = (svc: DigitalAngeloService) => {
    setEditingService(svc);
    setSvcName(svc.name);
    setSvcPrice(svc.recommendedPrice.toString());
    setSvcDesc(svc.description);
    setSvcEffort(svc.effortLevel);
    setServiceModalOpen(true);
  };

  const handleSaveService = (e: React.FormEvent) => {
    e.preventDefault();
    const priceNum = parseFloat(svcPrice);
    if (!svcName.trim() || isNaN(priceNum) || priceNum <= 0) return;

    if (editingService) {
      updateService({
        ...editingService,
        name: svcName.trim(),
        recommendedPrice: priceNum,
        description: svcDesc.trim(),
        effortLevel: svcEffort,
      });
    } else {
      addService({
        name: svcName.trim(),
        recommendedPrice: priceNum,
        description: svcDesc.trim(),
        effortLevel: svcEffort,
        isCustom: true,
      });
    }

    setServiceModalOpen(false);
  };

  // Handle Add Receivable
  const handleCreateReceivable = (e: React.FormEvent) => {
    e.preventDefault();
    const num = parseFloat(amount);
    if (!clientName || !serviceDescription || isNaN(num) || num <= 0) return;

    const matchedService = services.find((s) => s.id === selectedServiceId);

    addPendingReceivable({
      clientName: clientName.trim(),
      serviceDescription: serviceDescription.trim(),
      serviceCategory: matchedService ? matchedService.name : 'Outros Serviços',
      amount: num,
      effortLevel,
      status: 'pendente',
      dueDate: dueDate || new Date(Date.now() + 14 * 86400000).toISOString().split('T')[0],
      proposalFileName: proposalFile ? proposalFile.name : undefined,
    });

    setClientName('');
    setServiceDescription('');
    setAmount('');
    setDueDate('');
    setProposalFile(null);
    setShowAddReceivableForm(false);
  };

  // Upload proof and save to Puter.fs
  const handleUploadPaymentProof = async (receivableId: string, file: File) => {
    try {
      const now = new Date();
      const year = now.getFullYear();
      const monthNames = [
        'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
        'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
      ];
      const monthName = monthNames[now.getMonth()];

      const result = await saveReceiptToPuterFS(year, monthName, file.name, file);

      markReceivablePaidWithReceipt(receivableId, {
        fileName: file.name,
        filePath: result.filePath,
      });

      setExportNotice(
        `✓ Comprovativo gravado em "${result.filePath}"! Estado alterado para Pago e adicionado ao Saldo Digital.`
      );
      setTimeout(() => setExportNotice(null), 5000);
    } catch (err: any) {
      console.error('Error saving proof:', err);
      markReceivablePaidWithReceipt(receivableId, {
        fileName: file.name,
      });
      setExportNotice(`✓ Comprovativo associado com sucesso!`);
      setTimeout(() => setExportNotice(null), 3000);
    }
  };

  // Export / Open Monthly Receipts Folder in Puter.fs
  const handleExportMonthlyReceipts = async () => {
    setIsExporting(true);
    try {
      const now = new Date();
      const year = now.getFullYear();
      const monthNames = [
        'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
        'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
      ];
      const monthName = monthNames[now.getMonth()];
      const files = await listPuterReceipts(year, monthName);

      if (files.length === 0) {
        setExportNotice(`Pasta /Recibos/${year}/${monthName}: Nenhum ficheiro guardado ainda este mês.`);
      } else {
        setExportNotice(
          `Pasta /Recibos/${year}/${monthName}: ${files.length} recibos/comprovativos arquivados no seu Puter Drive!`
        );
      }
      setTimeout(() => setExportNotice(null), 6000);
    } catch (err: any) {
      console.error('Export error:', err);
      setExportNotice('Aceda aos seus ficheiros a qualquer momento no Puter Drive.');
      setTimeout(() => setExportNotice(null), 4000);
    } finally {
      setIsExporting(false);
    }
  };

  const getEffortBadge = (level: ServiceEffortLevel) => {
    switch (level) {
      case 'baixo':
        return { label: '🟢 Baixo Esforço / Rápido', color: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30' };
      case 'normal':
        return { label: '🟡 Esforço Normal', color: 'bg-amber-500/20 text-amber-300 border-amber-500/30' };
      case 'alto':
        return { label: '🔴 Alto Esforço / Exigente', color: 'bg-rose-500/20 text-rose-300 border-rose-500/30' };
    }
  };

  return (
    <div className="space-y-6 transform-gpu">
      {/* 1. RENTABILIDADE POR SERVIÇO & GESTÃO DINÂMICA DE PLANOS */}
      <div className="rounded-3xl glass-panel-glow p-4 sm:p-6 border-cyan-500/30">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-cyan-500/20 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-cyan-500/15 border border-cyan-500/40 text-cyan-400 shadow-lg shadow-cyan-500/20 shrink-0">
              <Layers className="w-5 h-5 text-cyan-400" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-bold text-white">Rentabilidade por Serviço</h2>
                <span className="rounded-md bg-cyan-500/20 px-2 py-0.5 text-[10px] font-bold text-cyan-300 border border-cyan-500/30">
                  DIGITALANGELO
                </span>
              </div>
              <p className="text-xs text-slate-300">
                Planos de trabalho, preços recomendados e classificação por nível de esforço
              </p>
            </div>
          </div>

          <button
            onClick={handleOpenAddService}
            className="flex items-center justify-center gap-1.5 rounded-2xl bg-gradient-to-r from-cyan-500 to-blue-600 px-4 py-2.5 min-h-[44px] text-xs font-bold text-white shadow-md shadow-cyan-500/25 hover:from-cyan-400 hover:to-blue-500 transition active:scale-95 touch-manipulation shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>+ Adicionar Novo Serviço/Plano</span>
          </button>
        </div>

        {/* NOTA DE ESCOPO DISCRETA */}
        <div className="mt-4 flex items-center gap-2.5 rounded-2xl bg-slate-900/80 border border-cyan-500/20 px-4 py-3 text-xs text-slate-300">
          <AlertCircle className="w-4 h-4 text-cyan-400 shrink-0" />
          <span>
            <strong className="text-white">Nota de Âmbito:</strong> Não realizo Lojas Online / E-commerce. Foco em websites institucionais rápidos, landing pages e design digital.
          </span>
        </div>

        {/* Lista Dinâmica de Serviços */}
        <div className="mt-5 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {services.map((svc) => {
            const badge = getEffortBadge(svc.effortLevel);

            return (
              <div
                key={svc.id}
                className="rounded-3xl p-5 border border-slate-800 bg-slate-900/70 hover:border-cyan-500/40 transition flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold border ${badge.color}`}>
                      {badge.label}
                    </span>

                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => handleOpenEditService(svc)}
                        className="rounded-xl border border-slate-700 p-1.5 min-h-[34px] min-w-[34px] flex items-center justify-center text-slate-400 hover:text-white active:scale-95 touch-manipulation"
                        title="Editar Plano"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => {
                          if (confirm(`Pretende eliminar o serviço "${svc.name}"?`)) {
                            deleteService(svc.id);
                          }
                        }}
                        className="rounded-xl border border-slate-700 p-1.5 min-h-[34px] min-w-[34px] flex items-center justify-center text-slate-400 hover:text-rose-400 active:scale-95 touch-manipulation"
                        title="Eliminar Plano"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="mt-3">
                    <h3 className="text-sm font-bold text-white line-clamp-1">{svc.name}</h3>
                    <p className="mt-1 text-xs text-slate-400 line-clamp-2 leading-relaxed">
                      {svc.description}
                    </p>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-800/80 flex items-center justify-between text-xs">
                  <span className="text-[11px] text-slate-400 font-medium">Preço Recomendado:</span>
                  <span className="text-base font-extrabold font-mono-numeric text-cyan-300">
                    {privacyMode ? '••••' : formatCurrency(svc.recommendedPrice, profile.currency)}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 2. RECEBIMENTOS PENDENTES & COMPROVATIVOS MB WAY (PUTER.FS) */}
      <div className="rounded-3xl glass-panel p-4 sm:p-6 border-cyan-500/20">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-cyan-500/15 border border-cyan-500/30 text-cyan-400 shrink-0">
              <Briefcase className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-white">Recebimentos Pendentes & Comprovativos</h2>
              <p className="text-xs text-slate-400">
                Arraste comprovativos de MB WAY/Transferência para arquivar no Puter.fs (/Recibos/AAAA/Mês)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              onClick={handleExportMonthlyReceipts}
              disabled={isExporting}
              className="flex items-center gap-1.5 rounded-2xl border border-cyan-500/40 bg-slate-900/90 hover:bg-cyan-950/40 px-3.5 py-2.5 min-h-[44px] text-xs font-bold text-cyan-300 hover:text-white transition active:scale-95 disabled:opacity-50 touch-manipulation"
              title="Aceder aos recibos e comprovativos guardados este mês no Puter.fs"
            >
              <FolderDown className="w-4 h-4 text-cyan-400" />
              <span>{isExporting ? 'A carregar...' : 'Exportar Recibos do Mês'}</span>
            </button>

            <button
              onClick={() => setShowAddReceivableForm(!showAddReceivableForm)}
              className="flex items-center gap-1.5 rounded-2xl bg-gradient-to-r from-cyan-500 to-blue-600 px-4 py-2.5 min-h-[44px] text-xs font-bold text-white shadow-md shadow-cyan-500/25 hover:from-cyan-400 hover:to-blue-500 transition active:scale-95 touch-manipulation"
            >
              <Plus className="w-4 h-4" />
              <span>Novo Orçamento / Trabalho</span>
            </button>
          </div>
        </div>

        {/* Puter.fs Export Notification */}
        {exportNotice && (
          <div className="mt-3 rounded-2xl bg-cyan-500/20 border border-cyan-500/40 p-3 text-xs font-semibold text-cyan-200 animate-fadeIn flex items-center justify-between">
            <span>{exportNotice}</span>
            <button onClick={() => setExportNotice(null)} className="ml-2 text-slate-400 hover:text-white">
              ✕
            </button>
          </div>
        )}

        {/* Add Receivable Form */}
        {showAddReceivableForm && (
          <form
            onSubmit={handleCreateReceivable}
            className="mt-5 rounded-2xl bg-slate-900/90 border border-cyan-500/30 p-4 space-y-4 animate-fadeIn"
          >
            <h3 className="text-xs font-bold uppercase tracking-wider text-cyan-400">
              Registar Novo Trabalho / Orçamento
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
              <div>
                <label className="text-xs text-slate-400">Cliente / Empresa</label>
                <input
                  type="text"
                  value={clientName}
                  onChange={(e) => setClientName(e.target.value)}
                  placeholder="Ex: Pastelaria Central, João Silva..."
                  className="mt-1 w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-400"
                  required
                />
              </div>

              <div>
                <label className="text-xs text-slate-400">Descrição do Trabalho</label>
                <input
                  type="text"
                  value={serviceDescription}
                  onChange={(e) => setServiceDescription(e.target.value)}
                  placeholder="Ex: Landing Page de Lançamento ou Flyer A5"
                  className="mt-1 w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-400"
                  required
                />
              </div>

              <div>
                <label className="text-xs text-slate-400">Plano / Categoria de Serviço</label>
                <select
                  value={selectedServiceId}
                  onChange={(e) => {
                    setSelectedServiceId(e.target.value);
                    const chosen = services.find((s) => s.id === e.target.value);
                    if (chosen) {
                      setAmount(chosen.recommendedPrice.toString());
                      setEffortLevel(chosen.effortLevel === 'baixo' ? 'rapido' : chosen.effortLevel === 'normal' ? 'trabalhoso' : 'muito_esforco');
                    }
                  }}
                  className="mt-1 w-full rounded-xl bg-slate-950 border border-slate-700 px-2.5 py-2 text-xs text-white focus:outline-none focus:border-cyan-400"
                >
                  {services.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.recommendedPrice} €)
                    </option>
                  ))}
                  <option value="custom">Outros Serviços Personalizados</option>
                </select>
              </div>

              <div>
                <label className="text-xs text-slate-400">Valor (€)</label>
                <input
                  type="number"
                  step="0.01"
                  min="1"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="0.00"
                  className="mt-1 w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-xs font-mono-numeric font-bold text-white focus:outline-none focus:border-cyan-400"
                  required
                />
              </div>

              <div>
                <label className="text-xs text-slate-400">Nível de Esforço</label>
                <select
                  value={effortLevel}
                  onChange={(e: any) => setEffortLevel(e.target.value)}
                  className="mt-1 w-full rounded-xl bg-slate-950 border border-slate-700 px-2.5 py-2 text-xs text-white focus:outline-none focus:border-cyan-400"
                >
                  <option value="rapido">🟢 Baixo Esforço / Rápido</option>
                  <option value="trabalhoso">🟡 Esforço Normal</option>
                  <option value="muito_esforco">🔴 Alto Esforço / Exigente</option>
                </select>
              </div>

              <div>
                <label className="text-xs text-slate-400">Data Prevista de Recebimento</label>
                <input
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="mt-1 w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-400"
                />
              </div>
            </div>

            {/* Proposal upload */}
            <div>
              <label className="text-xs text-slate-400 block mb-1">
                Anexar Proposta / Orçamento PDF ou Imagem (Opcional)
              </label>
              <input
                type="file"
                accept=".pdf,image/*"
                onChange={(e) => setProposalFile(e.target.files?.[0] || null)}
                className="text-xs text-slate-400 file:mr-3 file:py-1.5 file:px-3 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-cyan-500/20 file:text-cyan-300 hover:file:bg-cyan-500/30"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowAddReceivableForm(false)}
                className="rounded-xl px-4 py-2 text-xs text-slate-400 hover:text-white"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="rounded-xl bg-cyan-500 px-5 py-2 text-xs font-bold text-slate-950 hover:bg-cyan-400 active:scale-95"
              >
                Guardar Orçamento
              </button>
            </div>
          </form>
        )}

        {/* Hidden file input for payment proof upload */}
        <input
          type="file"
          ref={fileInputRef}
          accept="image/*,.pdf"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file && activeReceivableForProof) {
              handleUploadPaymentProof(activeReceivableForProof, file);
              setActiveReceivableForProof(null);
            }
          }}
        />

        {/* Receivables List */}
        <div className="mt-5 space-y-3">
          {pendingReceivables.length === 0 ? (
            <div className="p-8 text-center text-slate-400">
              <p className="text-sm font-semibold">Sem recebimentos pendentes no momento.</p>
              <button
                onClick={() => setShowAddReceivableForm(true)}
                className="mt-3 inline-flex items-center gap-1.5 rounded-2xl bg-cyan-500 px-4 py-2.5 text-xs font-bold text-slate-950 hover:bg-cyan-400"
              >
                <Plus className="w-4 h-4" /> Adicionar Primeiro Trabalho
              </button>
            </div>
          ) : (
            pendingReceivables.map((rec) => {
              const isPaid = rec.status === 'pago';

              return (
                <div
                  key={rec.id}
                  className={`rounded-2xl p-4 border transition-all flex flex-col md:flex-row md:items-center justify-between gap-3 ${
                    isPaid
                      ? 'border-emerald-500/30 bg-emerald-950/20 opacity-80'
                      : 'border-slate-800 bg-slate-900/70 hover:border-cyan-500/30'
                  }`}
                  onDragOver={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    const file = e.dataTransfer.files?.[0];
                    if (file) {
                      handleUploadPaymentProof(rec.id, file);
                    }
                  }}
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-white">{rec.clientName}</span>
                      <span className="text-xs text-slate-400">•</span>
                      <span className="text-xs text-slate-300">{rec.serviceDescription}</span>

                      {rec.effortLevel && (
                        <span className="text-[10px] rounded px-1.5 py-0.2 bg-slate-800 text-slate-300 font-medium">
                          {rec.effortLevel === 'rapido'
                            ? '🟢 Baixo Esforço'
                            : rec.effortLevel === 'trabalhoso'
                            ? '🟡 Normal'
                            : '🔴 Exigente'}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-3 text-[11px] text-slate-400">
                      <span>Prazo: {rec.dueDate}</span>
                      {rec.proposalFileName && (
                        <span className="flex items-center gap-1 text-cyan-400">
                          <FileText className="w-3 h-3" /> {rec.proposalFileName}
                        </span>
                      )}
                      {rec.receiptFileName && (
                        <span className="flex items-center gap-1 text-emerald-400">
                          <CheckCircle2 className="w-3 h-3" /> Comprovativo: {rec.receiptFileName}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-3 justify-between md:justify-end">
                    <span className="text-base font-extrabold font-mono-numeric text-white">
                      {formatCurrency(rec.amount, profile.currency)}
                    </span>

                    {/* Drag and drop proof or click to upload */}
                    {!isPaid ? (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setActiveReceivableForProof(rec.id);
                            fileInputRef.current?.click();
                          }}
                          className="flex items-center gap-1.5 rounded-xl border border-cyan-500/40 bg-cyan-950/30 px-3 py-2 min-h-[38px] text-xs font-semibold text-cyan-300 hover:bg-cyan-900/40 transition active:scale-95 touch-manipulation"
                          title="Anexar screenshot MB WAY ou comprovativo bancário"
                        >
                          <Smartphone className="w-3.5 h-3.5 text-cyan-400" />
                          <span>Anexar MB WAY</span>
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            markReceivablePaidWithReceipt(rec.id, {
                              fileName: 'Comprovativo MB WAY',
                            })
                          }
                          className="rounded-xl bg-emerald-600 px-3 py-2 min-h-[38px] text-xs font-bold text-white hover:bg-emerald-500 transition active:scale-95 touch-manipulation"
                        >
                          Marcar Pago
                        </button>
                      </div>
                    ) : (
                      <span className="rounded-xl bg-emerald-500/20 border border-emerald-500/40 px-3 py-1.5 text-xs font-bold text-emerald-300 flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Pago
                      </span>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        if (confirm(`Eliminar orçamento de "${rec.clientName}"?`)) {
                          deletePendingReceivable(rec.id);
                        }
                      }}
                      className="rounded-xl p-2 text-slate-500 hover:text-rose-400 transition"
                      title="Eliminar"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* 3. MODAL ADICIONAR / EDITAR PLANO DE SERVIÇO */}
      {serviceModalOpen && (
        <div className="fixed inset-0 z-[10000] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fadeIn">
          <div className="w-full max-w-lg rounded-3xl glass-panel-glow p-6 border-cyan-500/30 space-y-4">
            <h3 className="text-base font-bold text-white">
              {editingService ? 'Editar Serviço / Plano' : 'Novo Serviço / Plano DigitalAngelo'}
            </h3>

            <form onSubmit={handleSaveService} className="space-y-4">
              <div>
                <label className="text-xs font-semibold text-slate-300">Nome do Plano / Serviço</label>
                <input
                  type="text"
                  value={svcName}
                  onChange={(e) => setSvcName(e.target.value)}
                  placeholder="Ex: Consultoria & Suporte Web, Design de Interface..."
                  className="mt-1 w-full rounded-2xl bg-slate-900 border border-slate-700 px-4 py-2.5 text-xs text-white focus:outline-none focus:border-cyan-400"
                  required
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-300">Preço Recomendado (€)</label>
                <input
                  type="number"
                  step="0.01"
                  min="1"
                  value={svcPrice}
                  onChange={(e) => setSvcPrice(e.target.value)}
                  placeholder="150.00"
                  className="mt-1 w-full rounded-2xl bg-slate-900 border border-slate-700 px-4 py-2.5 text-xs font-mono-numeric font-bold text-white focus:outline-none focus:border-cyan-400"
                  required
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-300">Nível de Esforço</label>
                <select
                  value={svcEffort}
                  onChange={(e: any) => setSvcEffort(e.target.value)}
                  className="mt-1 w-full rounded-2xl bg-slate-900 border border-slate-700 px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-cyan-400"
                >
                  <option value="baixo">🟢 Baixo Esforço / Rápido</option>
                  <option value="normal">🟡 Esforço Normal</option>
                  <option value="alto">🔴 Alto Esforço / Exigente</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-300">Descrição Simples</label>
                <textarea
                  value={svcDesc}
                  onChange={(e) => setSvcDesc(e.target.value)}
                  placeholder="Descrição clara do que está incluído no serviço..."
                  rows={2}
                  className="mt-1 w-full rounded-2xl bg-slate-900 border border-slate-700 px-4 py-2 text-xs text-white focus:outline-none focus:border-cyan-400 resize-none"
                  required
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setServiceModalOpen(false)}
                  className="rounded-2xl px-4 py-2.5 min-h-[44px] text-xs font-semibold text-slate-400 hover:text-white"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="rounded-2xl bg-gradient-to-r from-cyan-500 to-blue-600 px-6 py-2.5 min-h-[44px] text-xs font-bold text-white shadow-md shadow-cyan-500/20 hover:from-cyan-400 hover:to-blue-500 transition active:scale-95"
                >
                  Guardar Plano
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export const FreelancerHub = memo(FreelancerHubComponent);
