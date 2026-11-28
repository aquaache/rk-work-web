import type { Metadata } from "next";
import { UnifiedEnterpriseSuite } from "@/components/UnifiedEnterpriseSuite";

export const metadata: Metadata = {
  title: "Administration & Caisse POS · RK Work OS",
  robots: { index: false },
  description:
    "Console d'administration tout-en-un RK Work OS : Caisse POS tactile, Commandes Web, Devis et Factures ICE, Stock et Sage 100.",
};

export default function AdminPage() {
  return <UnifiedEnterpriseSuite initialTab="orders" />;
}
