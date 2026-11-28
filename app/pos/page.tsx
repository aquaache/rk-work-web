import type { Metadata } from "next";
import { UnifiedEnterpriseSuite } from "@/components/UnifiedEnterpriseSuite";

export const metadata: Metadata = {
  title: "Caisse POS & Gestion Intégrée · RK Work",
  robots: { index: false },
  description:
    "Caisse tactile point de vente El Jadida et suite de gestion commerciale intégrée tout-en-un.",
};

export default function PosPage() {
  return <UnifiedEnterpriseSuite initialTab="pos" />;
}
