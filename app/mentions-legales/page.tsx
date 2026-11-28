import type { Metadata } from "next";
import { RK_WORK_INFO as rk } from "@/lib/store-info";
import { TextPage } from "@/components/TextPage";

export const metadata: Metadata = { title: "Mentions légales" };

export default function MentionsLegalesPage() {
  return (
    <TextPage
      title="Mentions légales"
      sections={[
        {
          heading: "Entreprise",
          body: (
            <>
              <p>{rk.legalName}, capital {rk.capital}</p>
              <p>Gérant : {rk.pdgName}</p>
              <p>Magasin : {rk.storeAddress}</p>
              <p>Siège : {rk.legalAddress}</p>
            </>
          ),
        },
        {
          heading: "Immatriculations",
          body: (
            <>
              <p>Registre de commerce : {rk.rc}</p>
              <p>ICE : {rk.ice}</p>
              <p>Identifiant fiscal : {rk.ifFiscal}</p>
              <p>Taxe professionnelle : {rk.patente}</p>
              <p>CNSS : {rk.cnss}</p>
            </>
          ),
        },
        {
          heading: "Contact",
          body: (
            <>
              <p>{rk.phoneGsm} et {rk.phoneFixed}</p>
              <p>{rk.email}</p>
            </>
          ),
        },
      ]}
    />
  );
}
