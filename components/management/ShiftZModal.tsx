"use client";

import React, { useState } from "react";
import {
  Banknote,
  CheckCircle2,
  AlertCircle,
  Printer,
  X,
  History,
  RotateCcw,
} from "lucide-react";
import type { RegisterShift } from "@/lib/types";
import { formatMAD, roundMAD, computeShiftClosing } from "@/lib/fiscal";
import { RK_WORK_INFO } from "@/lib/store-info";

interface ShiftZModalProps {
  isOpen: boolean;
  onClose: () => void;
  activeShift: RegisterShift | null;
  shiftHistory: RegisterShift[];
  onOpenShift: (cashierName: string, openingCash: number) => void;
  onCloseShift: (actualCash: number, notes?: string) => RegisterShift;
}

export function ShiftZModal({
  isOpen,
  onClose,
  activeShift,
  shiftHistory,
  onOpenShift,
  onCloseShift,
}: ShiftZModalProps) {
  const [cashierName, setCashierName] = useState("Karim (Comptoir)");
  const [openingCash, setOpeningCash] = useState("500");
  const [actualCashCounted, setActualCashCounted] = useState("");
  const [closingNotes, setClosingNotes] = useState("");
  const [generatedZReport, setGeneratedZReport] = useState<RegisterShift | null>(null);
  const [viewHistory, setViewHistory] = useState(false);

  if (!isOpen) return null;

  const handleOpen = (e: React.FormEvent) => {
    e.preventDefault();
    const val = parseFloat(openingCash) || 0;
    onOpenShift(cashierName, val);
  };

  const handleCloseSession = (e: React.FormEvent) => {
    e.preventDefault();
    const counted = parseFloat(actualCashCounted);
    if (isNaN(counted)) {
      alert("Veuillez saisir le montant réel en espèces compté dans le tiroir.");
      return;
    }
    const closed = onCloseShift(counted, closingNotes);
    setGeneratedZReport(closed);
  };

  const currentExpectedCash = activeShift
    ? roundMAD(activeShift.openingCash + activeShift.totalCashSales)
    : 0;

  const currentVariance = actualCashCounted
    ? roundMAD((parseFloat(actualCashCounted) || 0) - currentExpectedCash)
    : 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
      <div className="relative max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-2xl border border-line">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-line bg-slate-900 px-6 py-4 text-white">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-800 text-emerald-400">
              <Banknote className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold">Session de Caisse & Rapport Z</h2>
              <p className="text-xs text-slate-400">Contrôle du tiroir-caisse et clôture journalière</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-full text-slate-400 hover:bg-slate-800 hover:text-white"
            aria-label="Fermer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Mode 1: Display Z Report Print Ticket if just closed */}
          {generatedZReport ? (
            <div className="space-y-4">
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-emerald-900">
                <div className="flex items-center gap-2 font-bold text-sm">
                  <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                  <span>Session de caisse clôturée avec succès</span>
                </div>
                <p className="mt-1 text-xs text-emerald-800">
                  Le Rapport Z a été enregistré et archivé dans le journal de caisse.
                </p>
              </div>

              {/* Printable Thermal Receipt Style */}
              <div className="mx-auto max-w-sm rounded-lg border border-line bg-panel p-5 font-mono text-xs text-ink shadow-inner space-y-3">
                <div className="text-center space-y-1 border-b border-line pb-3">
                  <p className="font-bold text-sm tracking-wider uppercase">{RK_WORK_INFO.legalName}</p>
                  <p className="text-[11px] text-body">{RK_WORK_INFO.storeAddress}</p>
                  <p className="text-[11px] text-body">Tél: {RK_WORK_INFO.phoneGsm} · ICE: {RK_WORK_INFO.ice}</p>
                  <div className="pt-2">
                    <span className="rounded bg-slate-900 px-2 py-0.5 text-white font-bold text-[10px]">
                      RAPPORT Z DE CAISSE
                    </span>
                  </div>
                </div>

                <div className="space-y-1 text-[11px] border-b border-line pb-3">
                  <div className="flex justify-between">
                    <span className="text-body">Session ID :</span>
                    <span className="font-semibold">{generatedZReport.id}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-body">Caissier :</span>
                    <span className="font-semibold">{generatedZReport.cashierName}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-body">Ouverture :</span>
                    <span>{new Date(generatedZReport.openedAt).toLocaleString("fr-MA")}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-body">Clôture :</span>
                    <span>{generatedZReport.closedAt ? new Date(generatedZReport.closedAt).toLocaleString("fr-MA") : "En cours"}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-body">Tickets émis :</span>
                    <span className="font-bold">{generatedZReport.ticketCount}</span>
                  </div>
                </div>

                {/* Sales Breakdown */}
                <div className="space-y-1.5 text-[11px] border-b border-line pb-3">
                  <div className="flex justify-between">
                    <span>Espèces comptoir :</span>
                    <span className="font-semibold">{formatMAD(generatedZReport.totalCashSales)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Cartes bancaires TPE :</span>
                    <span className="font-semibold">{formatMAD(generatedZReport.totalCardSales)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Chèques encaissés :</span>
                    <span className="font-semibold">{formatMAD(generatedZReport.totalCheckSales)}</span>
                  </div>
                  <div className="flex justify-between border-t border-dashed border-line pt-1 font-bold text-ink">
                    <span>TOTAL VENTES TTC :</span>
                    <span>{formatMAD(generatedZReport.totalSalesTTC)}</span>
                  </div>
                </div>

                {/* Cash Drawer Control */}
                <div className="space-y-1.5 text-[11px] border-b border-line pb-3">
                  <div className="flex justify-between">
                    <span>Fond de caisse initial :</span>
                    <span>{formatMAD(generatedZReport.openingCash)}</span>
                  </div>
                  <div className="flex justify-between font-semibold">
                    <span>Espèces théoriques en tiroir :</span>
                    <span>{formatMAD(generatedZReport.closingCashExpected ?? 0)}</span>
                  </div>
                  <div className="flex justify-between font-bold text-slate-900">
                    <span>Espèces physiques comptées :</span>
                    <span>{formatMAD(generatedZReport.closingCashActual ?? 0)}</span>
                  </div>
                  <div className="flex justify-between pt-1 font-bold">
                    <span>Écart de caisse :</span>
                    <span
                      className={
                        (generatedZReport.cashDifference ?? 0) === 0
                          ? "text-emerald-700"
                          : (generatedZReport.cashDifference ?? 0) < 0
                          ? "text-red-600"
                          : "text-amber-600"
                      }
                    >
                      {formatMAD(generatedZReport.cashDifference ?? 0)}
                    </span>
                  </div>
                </div>

                <div className="text-center pt-2 text-[10px] text-body">
                  <p>Document officiel de contrôle journalier</p>
                  <p>RK WORK OS V2 · Sage 100 Synchronized</p>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-slate-900 px-5 text-sm font-semibold text-white hover:bg-slate-800"
                >
                  <Printer className="h-4 w-4" />
                  <span>Imprimer le Rapport Z</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setGeneratedZReport(null);
                    onClose();
                  }}
                  className="inline-flex min-h-[44px] items-center rounded-xl border border-line bg-white px-5 text-sm font-semibold text-ink hover:bg-panel"
                >
                  <span>Terminer</span>
                </button>
              </div>
            </div>
          ) : !activeShift ? (
            /* Mode 2: Open Shift Form */
            <form onSubmit={handleOpen} className="space-y-5">
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-amber-900">
                <div className="flex items-center gap-2 font-bold text-sm">
                  <AlertCircle className="h-5 w-5 text-amber-600" />
                  <span>Aucune session de caisse active</span>
                </div>
                <p className="mt-1 text-xs text-amber-800">
                  Ouvrez une nouvelle session pour enregistrer les encaissements et contrôler le tiroir-caisse.
                </p>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-body mb-1.5">
                  Nom du Caissier responsable *
                </label>
                <input
                  type="text"
                  required
                  value={cashierName}
                  onChange={(e) => setCashierName(e.target.value)}
                  className="w-full rounded-xl border border-line bg-white px-4 py-2.5 text-sm font-medium text-ink focus:border-brand focus:outline-none focus:ring-1 focus:ring-brand"
                  placeholder="Ex: Karim Benali"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-body mb-1.5">
                  Fond de caisse initial (Espèces en monnaie) *
                </label>
                <div className="relative">
                  <input
                    type="number"
                    step="0.5"
                    min="0"
                    required
                    value={openingCash}
                    onChange={(e) => setOpeningCash(e.target.value)}
                    className="w-full rounded-xl border border-line bg-white px-4 py-2.5 text-sm font-bold text-ink focus:border-brand focus:outline-none focus:ring-1 focus:ring-brand"
                    placeholder="500.00"
                  />
                  <span className="absolute right-4 top-2.5 text-sm font-bold text-body">DH</span>
                </div>
                <p className="mt-1 text-xs text-body">Montant de billets et pièces présent dans le tiroir au démarrage.</p>
              </div>

              <div className="flex justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="inline-flex min-h-[44px] items-center rounded-xl border border-line bg-white px-5 text-sm font-semibold text-ink hover:bg-panel"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-emerald-600 px-6 text-sm font-bold text-white shadow-md hover:bg-emerald-500 cursor-pointer"
                >
                  <Banknote className="h-4 w-4" />
                  <span>Ouvrir la Caisse</span>
                </button>
              </div>
            </form>
          ) : (
            /* Mode 3: Active Shift Overview & Closing Form */
            <form onSubmit={handleCloseSession} className="space-y-6">
              {/* Shift Stats Grid */}
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-xl border border-line bg-panel p-3.5 text-center">
                  <span className="text-[11px] font-semibold text-body">Fond Initial</span>
                  <p className="text-base font-bold text-ink">{formatMAD(activeShift.openingCash)}</p>
                </div>
                <div className="rounded-xl border border-line bg-panel p-3.5 text-center">
                  <span className="text-[11px] font-semibold text-body">Ventes Espèces</span>
                  <p className="text-base font-bold text-emerald-700">{formatMAD(activeShift.totalCashSales)}</p>
                </div>
                <div className="rounded-xl border border-line bg-panel p-3.5 text-center">
                  <span className="text-[11px] font-semibold text-body">Ventes Carte TPE</span>
                  <p className="text-base font-bold text-sky-700">{formatMAD(activeShift.totalCardSales)}</p>
                </div>
                <div className="rounded-xl border border-line bg-panel p-3.5 text-center">
                  <span className="text-[11px] font-semibold text-body">Total Encaissé</span>
                  <p className="text-base font-bold text-ink">{formatMAD(activeShift.totalSalesTTC)}</p>
                </div>
              </div>

              {/* Expected Cash Card */}
              <div className="rounded-xl border border-line bg-slate-900 p-4 text-white flex items-center justify-between">
                <div>
                  <span className="text-xs text-slate-400">Total théorique en tiroir (Fond + Espèces)</span>
                  <p className="text-2xl font-bold font-mono tracking-tight text-emerald-400">
                    {formatMAD(currentExpectedCash)}
                  </p>
                </div>
                <div className="text-right text-xs text-slate-300">
                  <p>{activeShift.ticketCount} ticket(s) émis</p>
                  <p className="text-slate-400">Ouvert à {new Date(activeShift.openedAt).toLocaleTimeString("fr-MA", { hour: "2-digit", minute: "2-digit" })}</p>
                </div>
              </div>

              {/* Cash Count Input */}
              <div className="space-y-2">
                <label className="block text-xs font-bold uppercase tracking-wider text-body">
                  Espèces physiques comptées dans le tiroir *
                </label>
                <div className="relative">
                  <input
                    type="number"
                    step="0.5"
                    min="0"
                    required
                    value={actualCashCounted}
                    onChange={(e) => setActualCashCounted(e.target.value)}
                    className="w-full rounded-xl border border-line bg-white px-4 py-3 text-lg font-bold text-ink focus:border-brand focus:outline-none focus:ring-1 focus:ring-brand font-mono"
                    placeholder="Saisir le total compté..."
                  />
                  <span className="absolute right-4 top-3.5 text-sm font-bold text-body">DH</span>
                </div>

                {/* Real-time Variance Badge */}
                {actualCashCounted ? (
                  <div
                    className={`rounded-lg p-2.5 text-xs font-bold flex items-center justify-between ${
                      currentVariance === 0
                        ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                        : currentVariance < 0
                        ? "bg-red-50 text-red-800 border border-red-200"
                        : "bg-amber-50 text-amber-800 border border-amber-200"
                    }`}
                  >
                    <span>
                      {currentVariance === 0
                        ? "Caisse parfaitement équilibrée"
                        : currentVariance < 0
                        ? "Écart : Déficit / Manquant de caisse"
                        : "Écart : Excédent / Surplus de caisse"}
                    </span>
                    <span className="font-mono text-sm">{formatMAD(currentVariance)}</span>
                  </div>
                ) : null}
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-body mb-1.5">
                  Remarques ou observations de fin de service
                </label>
                <input
                  type="text"
                  value={closingNotes}
                  onChange={(e) => setClosingNotes(e.target.value)}
                  className="w-full rounded-xl border border-line bg-white px-4 py-2 text-sm text-ink focus:border-brand focus:outline-none"
                  placeholder="Ex: RAS, monnaie vérifiée avec le responsable."
                />
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-line">
                <button
                  type="button"
                  onClick={() => setViewHistory(!viewHistory)}
                  className="inline-flex min-h-[44px] items-center gap-1.5 text-xs font-semibold text-body hover:text-ink cursor-pointer"
                >
                  <History className="h-4 w-4" />
                  <span>{viewHistory ? "Masquer historique" : `Historique des clôtures (${shiftHistory.length})`}</span>
                </button>

                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={onClose}
                    className="inline-flex min-h-[44px] items-center rounded-xl border border-line bg-white px-5 text-sm font-semibold text-ink hover:bg-panel cursor-pointer"
                  >
                    Fermer sans clôturer
                  </button>
                  <button
                    type="submit"
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-slate-900 px-6 text-sm font-bold text-white shadow-md hover:bg-slate-800 cursor-pointer"
                  >
                    <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                    <span>Clôturer la Caisse (Z)</span>
                  </button>
                </div>
              </div>

              {/* History Drawer */}
              {viewHistory && shiftHistory.length > 0 ? (
                <div className="rounded-xl border border-line bg-panel p-4 space-y-2 mt-4 max-h-48 overflow-y-auto">
                  <h4 className="text-xs font-bold uppercase text-body">Dernières sessions clôturées</h4>
                  {shiftHistory.map((h) => (
                    <div key={h.id} className="flex justify-between items-center text-xs py-1.5 border-b border-line last:border-0">
                      <div>
                        <span className="font-semibold text-ink">{h.cashierName}</span>
                        <span className="text-body text-[11px] ml-2">
                          {new Date(h.openedAt).toLocaleDateString("fr-MA")}
                        </span>
                      </div>
                      <div className="text-right">
                        <span className="font-bold text-ink">{formatMAD(h.totalSalesTTC)}</span>
                        <span className={`ml-2 text-[11px] ${h.cashDifference === 0 ? "text-emerald-600" : "text-amber-600"}`}>
                          Écart: {formatMAD(h.cashDifference ?? 0)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : null}
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
