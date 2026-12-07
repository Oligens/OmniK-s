"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const navigation = [
  { label: "Vue générale", href: "/dashboard", icon: "◫" },
  { label: "Ventes & caisse", href: "/dashboard/modules/sales", icon: "▣" },
  { label: "Produits", href: "/dashboard/modules/products", icon: "◇" },
  { label: "Stocks", href: "/dashboard/modules/inventory", icon: "▤" },
  { label: "Clients", href: "/dashboard/modules/customers", icon: "♙" },
  { label: "Fournisseurs", href: "/dashboard/modules/suppliers", icon: "⇄" },
  { label: "Achats", href: "/dashboard/modules/purchases", icon: "＋" },
  { label: "Trésorerie", href: "/dashboard/modules/cash", icon: "▱" },
  { label: "Comptabilité", href: "/dashboard/modules/accounting", icon: "≋" },
  { label: "Rapports", href: "/dashboard/modules/reports", icon: "▥" },
];

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  return (
    <div className="app-frame">
      <aside className="app-sidebar">
        <Link className="app-brand" href="/dashboard">
          <span className="app-brand-mark">O</span>
          <span><strong>OmniKès</strong><small>GESTION INTÉGRÉE</small></span>
        </Link>
        <div className="sidebar-caption">ESPACE DE TRAVAIL</div>
        <nav className="app-nav" aria-label="Navigation principale">
          {navigation.map((item) => {
            const active = item.href === "/dashboard" ? pathname === item.href : pathname.startsWith(item.href);
            return <Link key={item.href} href={item.href} className={active ? "nav-link active" : "nav-link"}>
              <span className="nav-icon" aria-hidden="true">{item.icon}</span>{item.label}
            </Link>;
          })}
        </nav>
        <div className="sidebar-bottom">
          <Link className={pathname === "/dashboard/modules/company" ? "nav-link active" : "nav-link"} href="/dashboard/modules/company"><span className="nav-icon">⚙</span>Entreprise & réglages</Link>
          <div className="preview-note"><span className="status-dot" /> Mode aperçu<br /><small>Connexion en préparation</small></div>
        </div>
      </aside>
      <div className="app-main">
        <header className="app-topbar">
          <div><span className="topbar-kicker">PLATEFORME DE GESTION</span><strong>Mon espace OmniKès</strong></div>
          <div className="topbar-right"><span className="preview-pill">Prévisualisation</span><span className="user-avatar">O</span></div>
        </header>
        <main className="app-page">{children}</main>
      </div>
    </div>
  );
}
