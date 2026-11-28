import Link from "next/link";
import { RK_WORK_INFO } from "@/lib/store-info";
import { Logo } from "@/components/Header";

const COLUMNS = [
  {
    title: "Boutique",
    links: [
      { href: "/boutique", label: "Tous les produits" },
      { href: "/retours-livraison", label: "Livraison et retours" },
      { href: "/cgv", label: "Conditions de vente" },
    ],
  },
  {
    title: "RK Work",
    links: [
      { href: "/a-propos", label: "Le magasin" },
      { href: "/contact", label: "Contact" },
      { href: "/mentions-legales", label: "Mentions légales" },
    ],
  },
  {
    title: "Management",
    links: [
      { href: "/management", label: "Console RK WORK OS" },
      { href: "/management?tab=pos", label: "Caisse POS Tactile" },
      { href: "/management?tab=orders", label: "Commandes Web" },
      { href: "/management?tab=pipeline", label: "Pipeline Commercial B2B" },
      { href: "/management?tab=stock", label: "Stock & Inventaire" },
      { href: "/management?tab=shift", label: "Sessions & Clôture Z" },
    ],
  },
] as const;

export function Footer() {
  return (
    <footer className="border-t border-line bg-white no-print">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-5">
          <div className="space-y-3 lg:col-span-2">
            <Logo />
            <p className="max-w-xs text-sm leading-relaxed text-body">{RK_WORK_INFO.storeAddress}</p>
            <p className="text-sm text-body">
              <a className="inline-flex min-h-[44px] items-center font-semibold text-ink" href={`tel:${RK_WORK_INFO.phoneGsmTel}`}>
                {RK_WORK_INFO.phoneGsm}
              </a>
              <br />
              <a className="inline-flex min-h-[44px] items-center hover:text-ink" href={`mailto:${RK_WORK_INFO.email}`}>
                {RK_WORK_INFO.email}
              </a>
            </p>
          </div>
          {COLUMNS.map((column) => (
            <nav key={column.title} aria-label={column.title}>
              <h2 className="mb-1 text-sm font-semibold">{column.title}</h2>
              <ul>
                {column.links.map((link) => (
                  <li key={link.href}>
                    <Link href={link.href} className="inline-flex min-h-[44px] items-center text-sm text-body hover:text-ink">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
        <p className="mt-10 border-t border-line pt-6 text-xs leading-relaxed text-body">
          © 2026 {RK_WORK_INFO.legalName}. RC {RK_WORK_INFO.rc}. ICE {RK_WORK_INFO.ice}.
        </p>
      </div>
    </footer>
  );
}
