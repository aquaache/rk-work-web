import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-20 text-center space-y-5">
      <h1 className="text-3xl font-bold text-ink">Page introuvable</h1>
      <p className="text-sm text-body">
        Ce produit ou cette page n&apos;existe plus.
      </p>
      <div className="flex justify-center gap-3">
        <Link
          href="/boutique"
          className="min-h-[44px] inline-flex items-center gap-2 rounded-full bg-brand px-5 text-sm font-semibold text-white hover:bg-brand-hover"
        >
          <ArrowLeft className="w-4 h-4" strokeWidth={1.75} />
          <span>Voir les produits</span>
        </Link>
      </div>
    </div>
  );
}
