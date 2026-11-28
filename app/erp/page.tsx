import type { Metadata } from "next";
import { UnifiedEnterpriseSuite } from "@/components/UnifiedEnterpriseSuite";

export const metadata: Metadata = {
  title: "RK WORK OS · Système Intégré ERP & POS",
  robots: { index: false },
  description:
    "Système intégré tout-en-un RK Work : Caisse POS tactile, Commandes Web, Pipeline commercial B2B (Devis, BC, BL, Factures ICE), Stock et Sage 100.",
};

export default function ErpPage() {
  return <UnifiedEnterpriseSuite initialTab="orders" />;
}
