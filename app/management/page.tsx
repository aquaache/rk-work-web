import type { Metadata } from "next";
import { UnifiedEnterpriseSuite } from "@/components/UnifiedEnterpriseSuite";

export const metadata: Metadata = {
  title: "Management · RK WORK OS V2",
  robots: { index: false },
  description:
    "Espace centralisé Management RK WORK OS V2 : Caisse POS tactile, Commandes Web, Pipeline B2B, Stock et Sage 100 Comptabilité.",
};

export default async function ManagementPage({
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

  return <UnifiedEnterpriseSuite initialTab={requestedTab || "orders"} />;
}
