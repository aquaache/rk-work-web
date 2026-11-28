import type { Metadata } from "next";
import { RK_WORK_INFO as rk } from "@/lib/store-info";
import { TextPage } from "@/components/TextPage";

export const metadata: Metadata = { title: "Livraison et retours" };

export default function RetoursLivraisonPage() {
  return (
    <TextPage
      title="Livraison et retours"
      sections={[
        {
          heading: "Retrait au magasin",
          body: <p>{rk.storeAddress}</p>,
        },
        {
          heading: "Livraison",
          body: <p>Appelez le {rk.phoneGsm} pour connaître le délai et le tarif de livraison de votre commande.</p>,
        },
        {
          heading: `Retour sous ${rk.returnPolicyDays} jours`,
          body: <p>Le produit doit être neuf, complet, dans son emballage d’origine et accompagné de sa facture.</p>,
        },
      ]}
    />
  );
}
