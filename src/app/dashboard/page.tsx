import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth/server";
import { withUserContext } from "@/lib/tenant";
import CompanyOnboarding from "@/components/company-onboarding";
import SignOutButton from "@/components/sign-out-button";

type Company = { id: string; legal_name: string; trade_name: string | null; role: string; currency: string };

export default async function DashboardPage() {
  const { data: session } = await auth.getSession();
  if (!session?.user) redirect("/auth/sign-in");

  const companies = await withUserContext(session.user.id, async (client) => {
    const result = await client.query<Company>(
      `SELECT c.id,c.legal_name,c.trade_name,m.role,c.functional_currency_code AS currency
       FROM company_memberships m JOIN companies c ON c.id=m.company_id
       JOIN app_users u ON u.id=m.user_id
       WHERE u.auth_subject=$1 AND m.is_active=true AND c.is_active=true
       ORDER BY c.created_at ASC`,
      [session.user.id],
    );
    return result.rows;
  });

  return (
    <main className="dashboard">
      <header><div><p className="eyebrow">OMNIKÈS · ESPACE DE GESTION</p><h1>Bonjour, {session.user.name || session.user.email}</h1><p className="muted">Sélectionnez une entreprise ou créez votre premier espace.</p></div><SignOutButton /></header>
      <section className="grid">
        <div className="panel"><div className="panel-head"><div><h2>Mes entreprises</h2><p>Accès isolé par société et par rôle.</p></div><span>{companies.length} société(s)</span></div>
          {companies.length ? <div className="company-list">{companies.map(company=><article key={company.id}><div className="company-icon">{company.legal_name.slice(0,1).toUpperCase()}</div><div className="company-info"><strong>{company.trade_name || company.legal_name}</strong><small>{company.role} · {company.currency}</small></div><Link href={`/dashboard/${company.id}`}>Ouvrir →</Link></article>)}</div> : <p className="empty">Aucune entreprise n'est encore associée à votre compte.</p>}
        </div>
        <CompanyOnboarding />
      </section>

    </main>
  );
}
