"use client";

import React, { useState } from "react";
import {
  FileText,
  Plus,
  Trash2,
  X,
  Building2,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import type { B2BClientProfile, ErpDocument, PaymentMethod, ProductRecord } from "@/lib/types";
import { formatMAD, roundMAD, validateMoroccanICE } from "@/lib/fiscal";

interface MultiLineQuoteModalProps {
  isOpen: boolean;
  onClose: () => void;
  products: ProductRecord[];
  clients: B2BClientProfile[];
  onCreateDevis: (params: {
    clientName: string;
    clientIce: string;
    clientCity: string;
    tenderRef?: string;
    paymentMethod: PaymentMethod;
    items: { product: ProductRecord; qty: number }[];
  }) => ErpDocument;
}

interface QuoteItemLine {
  productId: number;
  qty: number;
}

export function MultiLineQuoteModal({
  isOpen,
  onClose,
  products,
  clients,
  onCreateDevis,
}: MultiLineQuoteModalProps) {
  const [selectedClientId, setSelectedClientId] = useState(clients[0]?.id || "");
  const [isCustomClient, setIsCustomClient] = useState(false);
  const [customName, setCustomName] = useState("");
  const [customIce, setCustomIce] = useState("");
  const [customCity, setCustomCity] = useState("El Jadida");
  const [tenderRef, setTenderRef] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("Virement / Bon Admin");

  const [lines, setLines] = useState<QuoteItemLine[]>(() => {
    const p1 = products[0];
    const p2 = products[1] || products[0];
    return p1 && p2
      ? [
          { productId: p1.id, qty: 2 },
          { productId: p2.id, qty: 1 },
        ]
      : [];
  });

  const [errorMsg, setErrorMsg] = useState("");

  if (!isOpen) return null;

  const handleAddLine = () => {
    const nextProduct = products.find((p) => !lines.some((l) => l.productId === p.id)) || products[0];
    if (nextProduct) {
      setLines((prev) => [...prev, { productId: nextProduct.id, qty: 1 }]);
    }
  };

  const handleRemoveLine = (index: number) => {
    setLines((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleUpdateProduct = (index: number, productId: number) => {
    setLines((prev) =>
      prev.map((l, idx) => (idx === index ? { ...l, productId } : l))
    );
  };

  const handleUpdateQty = (index: number, qty: number) => {
    const safe = Math.max(1, Math.floor(qty));
    setLines((prev) =>
      prev.map((l, idx) => (idx === index ? { ...l, qty: safe } : l))
    );
  };

  // Compute live totals
  let totalTTC = 0;
  for (const l of lines) {
    const prod = products.find((p) => p.id === l.productId);
    if (prod) {
      totalTTC = roundMAD(totalTTC + prod.priceTTC * l.qty);
    }
  }
  const totalHT = roundMAD(totalTTC / 1.2);
  const totalTVA = roundMAD(totalTTC - totalHT);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (lines.length === 0) {
      setErrorMsg("Veuillez ajouter au moins une ligne d'article.");
      return;
    }

    let clientName = "";
    let clientIce = "";
    let clientCity = "El Jadida";

    if (isCustomClient) {
      if (!customName.trim()) {
        setErrorMsg("Le nom de l'entreprise est obligatoire.");
        return;
      }
      if (!validateMoroccanICE(customIce.trim())) {
        setErrorMsg("L'ICE doit comporter exactement 15 chiffres.");
        return;
      }
      clientName = customName.trim();
      clientIce = customIce.trim();
      clientCity = customCity.trim() || "El Jadida";
    } else {
      const found = clients.find((c) => c.id === selectedClientId);
      if (!found) {
        setErrorMsg("Veuillez sélectionner un client.");
        return;
      }
      clientName = found.name;
      clientIce = found.ice;
      clientCity = found.city;
    }

    const items = lines
      .map((l) => {
        const prod = products.find((p) => p.id === l.productId);
        return prod ? { product: prod, qty: l.qty } : null;
      })
      .filter(Boolean) as { product: ProductRecord; qty: number }[];

    onCreateDevis({
      clientName,
      clientIce,
      clientCity,
      tenderRef: tenderRef.trim() || undefined,
      paymentMethod,
      items,
    });

    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
      <div className="relative max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white shadow-2xl border border-line">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-line bg-slate-900 px-6 py-4 text-white">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-800 text-emerald-400">
              <FileText className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold">Constructeur de Devis B2B Multi-Lignes</h2>
              <p className="text-xs text-slate-400">Édition proforma officielle conforme DGI / ICE 15 chiffres</p>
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

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {errorMsg ? (
            <div className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs font-semibold text-red-800 flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0 text-red-600" />
              <span>{errorMsg}</span>
            </div>
          ) : null}

          {/* Client Selection */}
          <div className="rounded-xl border border-line bg-panel p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-body">
                Destinataire Entreprise / Compte B2B
              </span>
              <button
                type="button"
                onClick={() => setIsCustomClient(!isCustomClient)}
                className="text-xs font-bold text-brand hover:underline"
              >
                {isCustomClient ? "Sélectionner compte existant" : "+ Saisie compte personnalisé"}
              </button>
            </div>

            {!isCustomClient ? (
              <select
                value={selectedClientId}
                onChange={(e) => setSelectedClientId(e.target.value)}
                className="w-full rounded-xl border border-line bg-white px-4 py-2.5 text-sm font-semibold text-ink focus:border-brand focus:outline-none"
              >
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} — ICE: {c.ice} ({c.city})
                  </option>
                ))}
              </select>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input
                  type="text"
                  required
                  placeholder="Raison sociale *"
                  value={customName}
                  onChange={(e) => setCustomName(e.target.value)}
                  className="rounded-xl border border-line bg-white px-3 py-2 text-sm text-ink"
                />
                <input
                  type="text"
                  required
                  maxLength={15}
                  placeholder="ICE (15 chiffres) *"
                  value={customIce}
                  onChange={(e) => setCustomIce(e.target.value.replace(/\D/g, ""))}
                  className="rounded-xl border border-line bg-white px-3 py-2 text-sm text-ink font-mono"
                />
                <input
                  type="text"
                  placeholder="Ville"
                  value={customCity}
                  onChange={(e) => setCustomCity(e.target.value)}
                  className="rounded-xl border border-line bg-white px-3 py-2 text-sm text-ink"
                />
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <div>
                <label className="block text-[11px] font-bold text-body uppercase mb-1">
                  Réf. Appel d&apos;offre / Bon de commande
                </label>
                <input
                  type="text"
                  value={tenderRef}
                  onChange={(e) => setTenderRef(e.target.value)}
                  placeholder="Ex: AO-UCD-2026/04 ou BC-7821"
                  className="w-full rounded-xl border border-line bg-white px-3 py-2 text-xs text-ink"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-body uppercase mb-1">
                  Mode de règlement prévu
                </label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                  className="w-full rounded-xl border border-line bg-white px-3 py-2 text-xs font-semibold text-ink"
                >
                  <option value="Virement / Bon Admin">Virement bancaire / Bon administratif</option>
                  <option value="Chèque">Chèque d&apos;entreprise</option>
                  <option value="Carte TPE">Carte bancaire TPE</option>
                  <option value="Espèces">Espèces au comptoir</option>
                </select>
              </div>
            </div>
          </div>

          {/* Line Items Table */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-body">
                Articles &amp; Lignes de commande ({lines.length})
              </span>
              <button
                type="button"
                onClick={handleAddLine}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-brand hover:underline"
              >
                <Plus className="h-4 w-4" />
                <span>Ajouter un article</span>
              </button>
            </div>

            <div className="rounded-xl border border-line overflow-hidden">
              <table className="w-full text-left text-xs">
                <thead className="bg-panel border-b border-line text-body font-bold uppercase">
                  <tr>
                    <th className="px-4 py-2.5">Article / Matériel IT</th>
                    <th className="px-3 py-2.5 w-24 text-center">Quantité</th>
                    <th className="px-3 py-2.5 text-right">P.U TTC</th>
                    <th className="px-4 py-2.5 text-right">Total TTC</th>
                    <th className="w-10 px-2 py-2.5"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {lines.map((line, idx) => {
                    const prod = products.find((p) => p.id === line.productId);
                    const lineTotal = prod ? prod.priceTTC * line.qty : 0;
                    return (
                      <tr key={idx} className="hover:bg-panel/40">
                        <td className="px-4 py-2.5">
                          <select
                            value={line.productId}
                            onChange={(e) => handleUpdateProduct(idx, parseInt(e.target.value))}
                            className="w-full rounded-lg border border-line bg-white px-2 py-1 text-xs text-ink"
                          >
                            {products.map((p) => (
                              <option key={p.id} value={p.id}>
                                [{p.sku}] {p.name} ({formatMAD(p.priceTTC)})
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="px-3 py-2.5 text-center">
                          <input
                            type="number"
                            min="1"
                            value={line.qty}
                            onChange={(e) => handleUpdateQty(idx, parseInt(e.target.value) || 1)}
                            className="w-16 rounded-lg border border-line bg-white px-2 py-1 text-center font-bold text-ink"
                          />
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono text-body">
                          {prod ? formatMAD(prod.priceTTC) : "-"}
                        </td>
                        <td className="px-4 py-2.5 text-right font-mono font-bold text-ink">
                          {formatMAD(lineTotal)}
                        </td>
                        <td className="px-2 py-2.5 text-center">
                          {lines.length > 1 ? (
                            <button
                              type="button"
                              onClick={() => handleRemoveLine(idx)}
                              className="text-body hover:text-red-600 p-1"
                              aria-label="Supprimer"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          ) : null}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Financial Totals Preview */}
          <div className="flex justify-end">
            <div className="w-full max-w-xs rounded-xl border border-line bg-panel p-4 space-y-1.5 text-xs">
              <div className="flex justify-between text-body">
                <span>Total HT :</span>
                <span className="font-mono font-semibold">{formatMAD(totalHT)}</span>
              </div>
              <div className="flex justify-between text-body">
                <span>TVA (20%) :</span>
                <span className="font-mono font-semibold">{formatMAD(totalTVA)}</span>
              </div>
              <div className="flex justify-between text-sm font-bold text-ink border-t border-line pt-2">
                <span>Total TTC :</span>
                <span className="font-mono text-emerald-700">{formatMAD(totalTTC)}</span>
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-2 border-t border-line">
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
              <span>Créer le Devis B2B</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
