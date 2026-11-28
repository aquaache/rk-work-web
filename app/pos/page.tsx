import type { Metadata } from "next";
import { UnifiedEnterpriseSuite } from "@/components/UnifiedEnterpriseSuite";

export const metadata: Metadata = {
  title: "Caisse POS · Management RK WORK OS V2",
  robots: { index: false },
  description:
    "Caisse tactile point de vente El Jadida · Espace Management unifié RK WORK OS V2.",
};

export default function PosPage() {
  return <UnifiedEnterpriseSuite initialTab="pos" />;
}
