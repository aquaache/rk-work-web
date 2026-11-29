import type { Metadata } from "next";
import { RK_WORK_INFO } from "@/lib/store-info";
import { ContactFormClient } from "@/components/ContactFormClient";

export const metadata: Metadata = {
  title: "Contact",
  description:
    "Contactez RK Work à El Jadida par téléphone, WhatsApp ou e-mail pour un devis B2B, une commande ou un service après-vente.",
  alternates: {
    canonical: "/contact",
  },
};

const link = "inline-flex min-h-[44px] items-center font-medium text-ink underline decoration-line hover:decoration-ink";

export default function ContactPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 pb-24 pt-12 sm:px-6 lg:px-8">
      <h1 className="text-4xl font-bold tracking-[-0.03em] sm:text-5xl">Contactez-nous</h1>
      <p className="mt-4 max-w-xl text-lg text-body">
        Pour un devis, une commande ou un service après-vente.
      </p>

      <div className="mt-10 grid items-start gap-12 lg:grid-cols-[2fr_3fr]">
        <dl className="space-y-7">
          <div>
            <dt className="font-semibold">Téléphone</dt>
            <dd className="mt-1 flex flex-col">
              <a className={`${link} tabular-nums`} href={`tel:${RK_WORK_INFO.phoneGsmTel}`}>{RK_WORK_INFO.phoneGsm}</a>
              <a className={`${link} tabular-nums`} href={`tel:${RK_WORK_INFO.phoneFixedTel}`}>{RK_WORK_INFO.phoneFixed}</a>
            </dd>
          </div>
          <div>
            <dt className="font-semibold">E-mail</dt>
            <dd className="mt-1"><a className={link} href={`mailto:${RK_WORK_INFO.email}`}>{RK_WORK_INFO.email}</a></dd>
          </div>
          <div>
            <dt className="font-semibold">Magasin</dt>
            <dd className="mt-1 text-body">{RK_WORK_INFO.storeAddress}</dd>
            <dd><a className={link} href={RK_WORK_INFO.googleMapsUrl} target="_blank" rel="noopener noreferrer">Voir l’itinéraire</a></dd>
          </div>
          <div>
            <dt className="font-semibold">Horaires</dt>
            <dd className="mt-1 text-body">Lundi au vendredi : 9h00 à 12h30 et 14h30 à 18h30</dd>
            <dd className="text-body">Samedi : 9h00 à 12h30</dd>
          </div>
        </dl>
        <ContactFormClient />
      </div>
    </div>
  );
}
