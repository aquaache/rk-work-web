import type { Metadata } from "next";
import Link from "next/link";
import { RK_WORK_INFO } from "@/lib/store-info";

export const metadata: Metadata = {
  title: "Le magasin",
  description:
    "RK Work à El Jadida depuis 2017 : matériel informatique, téléphonie IP et vidéosurveillance pour entreprises, administrations et particuliers.",
  alternates: {
    canonical: "/a-propos",
  },
};

export default function AProposPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 pb-24 pt-12 sm:px-6">
      <h1 className="text-4xl font-bold tracking-[-0.03em] sm:text-5xl">
        RK Work, à El Jadida depuis {RK_WORK_INFO.foundedYear}
      </h1>
      <p className="mt-6 text-lg leading-relaxed text-body">
        RK Work fournit le matériel de bureau, l’informatique, la téléphonie IP et les consommables
        à El Jadida et partout au Maroc.
      </p>
      <p className="mt-4 text-lg leading-relaxed text-body">
        Nous travaillons avec les PME, les grandes entreprises, les indépendants et les
        établissements publics, avec des équipements fiables et un service rapide.
      </p>
      <div className="mt-10 flex flex-col gap-3 sm:flex-row">
        <Link href="/boutique" className="inline-flex min-h-[52px] items-center justify-center rounded-full bg-brand px-7 font-semibold text-white hover:bg-brand-hover">
          Voir les produits
        </Link>
        <Link href="/contact" className="inline-flex min-h-[52px] items-center justify-center rounded-full border border-line px-7 font-semibold hover:border-ink">
          Nous contacter
        </Link>
      </div>
    </div>
  );
}
