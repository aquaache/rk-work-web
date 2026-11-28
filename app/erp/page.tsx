import type { Metadata } from "next";
import { UnifiedEnterpriseSuite } from "@/components/UnifiedEnterpriseSuite";

export const metadata: Metadata = {
  title: "Pipeline Commercial · Management RK WORK OS V2",
  robots: { index: false },
  description:
    "Pipeline commercial B2B (Devis, BC, BL, Factures ICE), Stock et Sage 100 · Management RK WORK OS V2.",
};

export default function ErpPage() {
  return <UnifiedEnterpriseSuite initialTab="pipeline" />;
}
