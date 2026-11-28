"use client";

import React from "react";
import { RotateCcw, AlertTriangle } from "lucide-react";

export default function ErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="mx-auto max-w-xl px-4 py-16 text-center space-y-4">
      <div className="mx-auto h-12 w-12 rounded-xl border border-red-200 bg-red-50 flex items-center justify-center">
        <AlertTriangle className="w-6 h-6 text-red-600" strokeWidth={1.75} />
      </div>
      <h1 className="text-xl font-bold text-ink">Erreur d&apos;affichage détectée</h1>
      <p className="text-sm text-body">
        {error.message || "Une erreur inattendue est survenue lors du chargement de cette vue."}
      </p>
      <button
        type="button"
        onClick={reset}
        className="min-h-[44px] inline-flex items-center gap-2 rounded-full bg-ink px-5 text-sm font-semibold text-white hover:bg-black cursor-pointer"
      >
        <RotateCcw className="w-4 h-4" strokeWidth={1.75} />
        <span>Réessayer</span>
      </button>
    </div>
  );
}
