import type { Metadata } from "next";
import { RK_WORK_INFO as rk } from "@/lib/store-info";
import { TextPage } from "@/components/TextPage";

export const metadata: Metadata = { title: "Conditions de vente" };

export default function CgvPage() {
  return (
    <TextPage
      title="Conditions de vente"
      sections={[
        {
          heading: "Objet",
          body: <p>Ces conditions s’appliquent aux commandes passées auprès de {rk.legalName}, en magasin, sur devis ou en ligne, par les particuliers, les entreprises et les établissements publics.</p>,
        },
        {
          heading: "Prix",
          body: <p>Les prix sont en dirhams marocains, affichés hors taxes ou toutes taxes comprises (TVA 20 %). La facture d’une entreprise mentionne l’ICE du vendeur et celui de l’acheteur.</p>,
        },
        {
          heading: "Retrait et livraison",
          body: <p>Le retrait se fait au magasin : {rk.storeAddress}. Les conditions de livraison sont confirmées avec le devis ou la commande.</p>,
        },
        {
          heading: "Retours",
          body: <p>Les retours sont acceptés sous {rk.returnPolicyDays} jours pour un produit neuf, dans son emballage d’origine et accompagné de sa facture.</p>,
        },
      ]}
    />
  );
}
