"use client";

import React, { useState } from "react";
import {
  Package,
  CheckCircle2,
  AlertCircle,
  X,
  History,
  RotateCcw,
} from "lucide-react";
import type { ProductRecord, StockAdjustmentRecord } from "@/lib/types";
import { formatMAD } from "@/lib/fiscal";

interface StockAdjustmentModalProps {
  isOpen: boolean;
  onClose: () => void;
  products: ProductRecord[];
  getStock: (id: number) => number;
  stockAdjustments: StockAdjustmentRecord[];
  onAdjustStock: (
    sku: string,
    actualStock: number,
    reason: string
  ) => { ok: boolean; error?: string };
  initialProduct?: ProductRecord | null;
}

export function StockAdjustmentModal({
  isOpen,
  onClose,
  products,
  getStock,
  stockAdjustments,
  onAdjustStock,
  initialProduct,
}: StockAdjustmentModalProps) {
  const [selectedProductId, setSelectedProductId] = useState<number>(
    initialProduct?.id || products[0]?.id || 0
  );
  const [countedQty, setCountedQty] = useState<string>("");
  const [reason, setReason] = useState("Inventaire physique périodique");
  const [showHistory, setShowHistory] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: "ok" | "err"; text: string } | null>(
    null
  );

  if (!isOpen) return null;

  const currentProduct = products.find((p) => p.id === selectedProductId) || products[0];
  const theoreticalStock = currentProduct ? getStock(currentProduct.id) : 0;
  const countedNum = parseInt(countedQty);
  const delta = !isNaN(countedNum) ? countedNum - theoreticalStock : 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentProduct) return;
    if (isNaN(countedNum) || countedNum < 0) {
      setStatusMsg({ type: "err", text: "Veuillez entrer une quantité positive valide." });
      return;
    }

    const res = onAdjustStock(currentProduct.sku, countedNum, reason);
    if (res.ok) {
      setStatusMsg({
        type: "ok",
        text: `Stock régularisé pour [${currentProduct.sku}] : ${theoreticalStock} → ${countedNum} (${delta >= 0 ? "+" : ""}${delta} unités).`,
      });
      setCountedQty("");
    } else {
      setStatusMsg({ type: "err", text: res.error || "Erreur lors de l'ajustement." });
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
      <div className="relative max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-2xl border border-line">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-line bg-slate-900 px-6 py-4 text-white">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-800 text-emerald-400">
              <Package className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold">Inventaire Physique &amp; Régularisation</h2>
              <p className="text-xs text-slate-400">Ajustement du stock théorique vs réel et traçabilité</p>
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

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {statusMsg ? (
            <div
              className={`rounded-xl border p-3.5 text-xs font-semibold flex items-center gap-2 ${
                statusMsg.type === "ok"
                  ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                  : "border-red-200 bg-red-50 text-red-800"
              }`}
            >
              {statusMsg.type === "ok" ? (
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
              ) : (
                <AlertCircle className="h-4 w-4 shrink-0 text-red-600" />
              )}
              <span>{statusMsg.text}</span>
            </div>
          ) : null}

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-body mb-1.5">
              Sélectionner le matériel IT *
            </label>
            <select
              value={selectedProductId}
              onChange={(e) => {
                setSelectedProductId(parseInt(e.target.value));
                setCountedQty("");
                setStatusMsg(null);
              }}
              className="w-full rounded-xl border border-line bg-white px-4 py-2.5 text-sm font-semibold text-ink focus:border-brand focus:outline-none"
            >
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  [{p.sku}] {p.name} — Stock actuel : {getStock(p.id)} unités
                </option>
              ))}
            </select>
          </div>

          {currentProduct ? (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <div className="rounded-xl border border-line bg-panel p-3.5 text-center">
                <span className="text-[11px] font-semibold text-body">Stock Théorique</span>
                <p className="text-xl font-bold font-mono text-ink">{theoreticalStock} u.</p>
              </div>
              <div className="rounded-xl border border-line bg-panel p-3.5 text-center">
                <span className="text-[11px] font-semibold text-body">Prix Unitaire TTC</span>
                <p className="text-sm font-bold font-mono text-ink mt-1">
                  {formatMAD(currentProduct.priceTTC)}
                </p>
              </div>
              <div className="col-span-2 sm:col-span-1 rounded-xl border border-line bg-panel p-3.5 text-center">
                <span className="text-[11px] font-semibold text-body">Écart détecté</span>
                <p
                  className={`text-xl font-bold font-mono ${
                    delta === 0
                      ? "text-emerald-700"
                      : delta < 0
                      ? "text-red-600"
                      : "text-amber-600"
                  }`}
                >
                  {countedQty ? `${delta >= 0 ? "+" : ""}${delta} u.` : "-"}
                </p>
              </div>
            </div>
          ) : null}

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-body mb-1.5">
              Quantité réelle comptée en rayon / magasin *
            </label>
            <input
              type="number"
              min="0"
              required
              value={countedQty}
              onChange={(e) => setCountedQty(e.target.value)}
              className="w-full rounded-xl border border-line bg-white px-4 py-3 text-lg font-bold text-ink focus:border-brand focus:outline-none font-mono"
              placeholder="Ex: 8"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-body mb-1.5">
              Motif de la régularisation
            </label>
            <select
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full rounded-xl border border-line bg-white px-4 py-2.5 text-sm text-ink focus:border-brand focus:outline-none"
            >
              <option value="Inventaire physique périodique">Inventaire physique périodique</option>
              <option value="Casse / Matériel défectueux">Casse / Matériel défectueux</option>
              <option value="Correction d'erreur de saisie">Correction d&apos;erreur de saisie</option>
              <option value="Réception fournisseur / Ajustement">Réception fournisseur / Ajustement</option>
              <option value="Démarquage inconnu">Démarquage inconnu</option>
            </select>
          </div>

          <div className="flex items-center justify-between pt-3 border-t border-line">
            <button
              type="button"
              onClick={() => setShowHistory(!showHistory)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-body hover:text-ink cursor-pointer"
            >
              <History className="h-4 w-4" />
              <span>{showHistory ? "Masquer historique" : `Historique des régularisations (${stockAdjustments.length})`}</span>
            </button>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={onClose}
                className="inline-flex min-h-[44px] items-center rounded-xl border border-line bg-white px-5 text-sm font-semibold text-ink hover:bg-panel cursor-pointer"
              >
                Annuler
              </button>
              <button
                type="submit"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-slate-900 px-6 text-sm font-bold text-white shadow-md hover:bg-slate-800 cursor-pointer"
              >
                <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                <span>Régulariser le stock</span>
              </button>
            </div>
          </div>

          {/* History Drawer */}
          {showHistory && stockAdjustments.length > 0 ? (
            <div className="rounded-xl border border-line bg-panel p-4 space-y-2 max-h-48 overflow-y-auto">
              <h4 className="text-xs font-bold uppercase text-body">Dernières régularisations enregistrées</h4>
              {stockAdjustments.map((adj) => (
                <div key={adj.id} className="flex justify-between items-center text-xs py-1.5 border-b border-line last:border-0">
                  <div>
                    <span className="font-semibold text-ink">[{adj.sku}] {adj.name}</span>
                    <p className="text-[11px] text-body">{adj.reason} · par {adj.adjustedBy}</p>
                  </div>
                  <div className="text-right">
                    <span className="font-mono text-ink">{adj.previousStock} → {adj.actualStock} u.</span>
                    <span className={`ml-2 font-bold ${adj.delta >= 0 ? "text-emerald-700" : "text-red-600"}`}>
                      {adj.delta >= 0 ? "+" : ""}{adj.delta}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ) : null}
        </form>
      </div>
    </div>
  );
}
