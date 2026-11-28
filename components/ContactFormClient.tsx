"use client";

import React, { useState } from "react";
import { MessageCircle, CheckCircle2, Send } from "lucide-react";
import { buildWhatsAppUrl } from "@/lib/fiscal";
import { RK_WORK_INFO } from "@/lib/store-info";

export function ContactFormClient() {
  const [name, setName] = useState("");
  const [company, setCompany] = useState("");
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim() || !message.trim()) return;
    setSubmitted(true);
  };

  const waText = `Bonjour RK Work, message de ${name}${
    company ? ` (${company})` : ""
  } — Tél: ${phone} :\n${message}`;

  return (
    <div className="rounded-3xl bg-panel p-6 sm:p-8 space-y-5">
      <h2 className="text-lg font-bold text-ink">
        Envoyer un message
      </h2>

      {submitted ? (
        <div className="space-y-4">
          <div className="rounded-2xl border border-emerald-200 bg-brand-soft p-4 flex items-start gap-3">
            <CheckCircle2 className="w-5 h-5 text-brand shrink-0 mt-0.5" strokeWidth={1.75} />
            <div className="text-xs text-brand-ink">
              <p className="font-bold text-sm">Votre message est prêt</p>
              <p className="mt-1">
                Envoyez-le au magasin sur WhatsApp.
              </p>
            </div>
          </div>
          <a
            href={buildWhatsAppUrl(waText, RK_WORK_INFO.whatsappDigits)}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[44px] w-full inline-flex items-center justify-center gap-2 rounded-full bg-brand px-4 text-sm font-semibold text-white hover:bg-brand-hover"
          >
            <MessageCircle className="w-4 h-4" strokeWidth={1.75} />
            <span>Ouvrir WhatsApp</span>
          </a>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="c-name" className="block text-sm font-semibold text-ink mb-1.5">
                Nom complet *
              </label>
              <input
                id="c-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Votre nom"
                className="w-full min-h-[44px] rounded-xl border border-line bg-white px-3 text-base text-ink placeholder:text-body"
              />
            </div>
            <div>
              <label htmlFor="c-company" className="block text-sm font-semibold text-ink mb-1.5">
                Entreprise ou organisme
              </label>
              <input
                id="c-company"
                type="text"
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                placeholder="Faculté, société..."
                className="w-full min-h-[44px] rounded-xl border border-line bg-white px-3 text-base text-ink placeholder:text-body"
              />
            </div>
          </div>
          <div>
            <label htmlFor="c-phone" className="block text-sm font-semibold text-ink mb-1.5">
              Téléphone / WhatsApp *
            </label>
            <input
              id="c-phone"
              type="tel"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+212 6 XX XX XX XX"
              className="w-full min-h-[44px] rounded-xl border border-line bg-white px-3 text-base text-ink placeholder:text-body"
            />
          </div>
          <div>
            <label htmlFor="c-msg" className="block text-sm font-semibold text-ink mb-1.5">
              Votre besoin *
            </label>
            <textarea
              id="c-msg"
              rows={4}
              required
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Produits et quantités"
              className="w-full rounded-2xl border border-line bg-white p-3 text-base text-ink placeholder:text-body"
            />
          </div>
          <button
            type="submit"
            className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-full bg-brand px-6 text-sm font-semibold text-white hover:bg-brand-hover cursor-pointer"
          >
            <Send className="w-4 h-4" strokeWidth={1.75} />
            <span>Continuer</span>
          </button>
        </form>
      )}
    </div>
  );
}
