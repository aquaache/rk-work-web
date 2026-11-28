import type { Metadata } from "next";
import { UnifiedEnterpriseSuite } from "@/components/UnifiedEnterpriseSuite";

export const metadata: Metadata = {
  title: "Management · RK WORK OS V2",
  robots: { index: false },
  description:
    "Console unifiée Management RK WORK OS V2 : Caisse POS tactile, Commandes Web, Devis et Factures ICE, Stock et Sage 100.",
};

export default async function AdminPage({
  searchParams,
}: {
  searchParams?: Promise<{ tab?: string }>;
}) {
  const sp = await searchParams;
  const requestedTab = sp?.tab as
    | "pos"
    | "orders"
    | "pipeline"
    | "stock"
    | "clients"
    | "sage"
    | "shift"
    | undefined;

  return <UnifiedEnterpriseSuite initialTab={requestedTab || "pos"} />;
}
