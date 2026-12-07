import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth/server";
import { withUserContext } from "@/lib/tenant";
import CompanyOnboarding from "@/components/company-onboarding";

type Company = { id: string; legal_name: string; trade_name: string | null; role: string; currency: string };

export default async function DashboardPage() {
  const { data: session } = await auth.getSession();
  if (!session?.user) redirect("/auth/sign-in");

  const companies = await withUserContext(session.user.id, async (client) => {
    const result = await client.query<Company>(
      `SELECT c.id,c.legal_name,c.trade_name,m.role,c.functional_currency_code AS currency
       FROM company_memberships m JOIN companies c ON c.id=m.company_id
       WHERE m.user_id=(SELECT id FROM app_users WHERE auth_subject=$1)
         AND m.is_active=true AND c.is_active=true
       ORDER BY c.created_at ASC`,
      [session.user.id],
    );
    return result.rows;
  });

  return (
    <main className="dashboard">
      <header><div><p className="eyebrow">OMNIKÈS · ESPACE DE GESTION</p><h1>Bonjour, {session.user.name || session.user.email}</h1><p className="muted">Sélectionnez une entreprise ou créez votre premier espace.</p></div><form action="/api/auth/sign-out" method="post"><button className="signout" formAction={undefined} onClick={undefined}>Session active</button></form></header>
      <section className="grid">
        <div className="panel"><div className="panel-head"><div><h2>Mes entreprises</h2><p>Accès isolé par société et par rôle.</p></div><span>{companies.length} société(s)</span></div>
          {companies.length ? <div className="company-list">{companies.map(company=><article key={company.id}><div className="company-icon">{company.legal_name.slice(0,1).toUpperCase()}</div><div className="company-info"><strong>{company.trade_name || company.legal_name}</strong><small>{company.role} · {company.currency}</small></div><Link href={`/dashboard/${company.id}`}>Ouvrir →</Link></article>)}</div> : <p className="empty">Aucune entreprise n'est encore associée à votre compte.</p>}
        </div>
        <CompanyOnboarding />
      </section>
      <style jsx>{`
        .dashboard{max-width:1180px;margin:auto;padding:clamp(24px,5vw,56px) 20px;min-height:100vh}
        header{display:flex;justify-content:space-between;align-items:center;gap:20px;margin-bottom:34px}.eyebrow{font-size:11px;letter-spacing:.18em;color:#b18a19;font-weight:800}
        h1{font-size:clamp(26px,4vw,38px);letter-spacing:-.04em;margin:8px 0}.muted,p{color:#64748b}
        .grid{display:grid;grid-template-columns:1.2fr .8fr;gap:20px}.panel{padding:26px;border:1px solid rgba(148,163,184,.25);border-radius:22px;background:rgba(255,255,255,.84);box-shadow:0 15px 50px rgba(15,41,74,.06)}
        .panel-head{display:flex;justify-content:space-between;gap:12px;align-items:start}.panel h2{margin:0;font-size:20px}.panel-head p{margin:6px 0 22px;font-size:13px}.panel-head span{font-size:12px;color:#173f83;background:#edf3ff;padding:7px 10px;border-radius:20px}
        .company-list{display:grid;gap:10px}.company-list article{display:flex;align-items:center;gap:12px;padding:13px;border:1px solid #e8edf4;border-radius:15px}
        .company-icon{width:40px;height:40px;display:grid;place-items:center;background:#edf3ff;color:#173f83;border-radius:12px;font-weight:900}.company-info{display:grid;gap:4px;flex:1}.company-info small{color:#64748b;text-transform:capitalize}.company-list a{font-weight:800;color:#173f83;font-size:13px}
        .empty{padding:18px;background:#f8fafc;border-radius:12px;font-size:13px}.signout{border:1px solid #dbe2ec;background:white;padding:10px 13px;border-radius:11px;color:#52627a}
        @media(max-width:760px){.grid{grid-template-columns:1fr}header{align-items:flex-start;flex-direction:column}}
      `}</style>
    </main>
  );
}
