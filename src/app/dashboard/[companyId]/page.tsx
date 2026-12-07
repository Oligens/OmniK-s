import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { auth } from "@/lib/auth/server";
import { withTenantContext } from "@/lib/tenant";
import AddMemberForm from "@/components/add-member-form";

type Member = { email:string; full_name:string|null; role:string; created_at:string };

export default async function CompanyWorkspace({params}:{params:Promise<{companyId:string}>}) {
  const {data:session}=await auth.getSession();
  if(!session?.user) redirect("/auth/sign-in");
  const {companyId}=await params;
  try {
    const data=await withTenantContext(session.user.id,companyId,async(client)=>{
      const company=await client.query("SELECT id,legal_name,trade_name,functional_currency_code FROM companies WHERE id=$1 AND is_active=true",[companyId]);
      if(!company.rowCount) return null;
      const members=await client.query<Member>(
        `SELECT u.email,u.full_name,m.role,m.created_at
         FROM company_memberships m JOIN app_users u ON u.id=m.user_id
         WHERE m.company_id=$1 AND m.is_active=true ORDER BY m.created_at`,
        [companyId],
      );
      const actor=await client.query(
        `SELECT m.role FROM company_memberships m JOIN app_users u ON u.id=m.user_id
         WHERE m.company_id=$1 AND u.auth_subject=$2`,
        [companyId,session.user.id],
      );
      return {company:company.rows[0],members:members.rows,role:actor.rows[0]?.role as string};
    });
    if(!data) notFound();
    return <main className="workspace">
      <Link href="/dashboard" className="back">← Toutes mes entreprises</Link>
      <p className="eyebrow">ESPACE ENTREPRISE · {data.role.toUpperCase()}</p>
      <h1>{data.company.trade_name || data.company.legal_name}</h1>
      <p className="muted">Devise fonctionnelle : {data.company.functional_currency_code}. Un établissement est configuré pour cette entreprise.</p>
      <section className="panel">
        <div className="heading"><div><h2>Équipe et rôles</h2><p>Les accès sont limités à cette entreprise.</p></div><span>{data.members.length} membre(s)</span></div>
        <div className="members">{data.members.map(member=><article key={member.email}><div className="avatar">{(member.full_name||member.email).slice(0,1).toUpperCase()}</div><div className="identity"><strong>{member.full_name||member.email}</strong><small>{member.email}</small></div><span className="role">{member.role.replace("_"," ")}</span></article>)}</div>
        {["owner","admin"].includes(data.role) && <AddMemberForm companyId={companyId} />}
      </section>
      <style jsx>{`
        .workspace{max-width:980px;margin:auto;padding:clamp(24px,5vw,56px) 20px;min-height:100vh}.back{color:#173f83;font-weight:800;font-size:13px}
        .eyebrow{margin:30px 0 8px;color:#b18a19;font-size:11px;font-weight:800;letter-spacing:.18em}h1{margin:0;font-size:clamp(28px,5vw,42px);letter-spacing:-.04em}.muted{color:#64748b;line-height:1.6}
        .panel{margin-top:30px;padding:26px;border:1px solid rgba(148,163,184,.25);border-radius:22px;background:rgba(255,255,255,.86);box-shadow:0 15px 50px rgba(15,41,74,.06)}
        .heading{display:flex;justify-content:space-between;align-items:start;gap:12px}.heading h2{margin:0}.heading p{margin:5px 0 20px;color:#64748b;font-size:13px}.heading span{font-size:12px;color:#173f83;background:#edf3ff;padding:7px 10px;border-radius:20px}
        .members{display:grid;gap:9px}.members article{display:flex;align-items:center;gap:12px;padding:12px;border:1px solid #e8edf4;border-radius:14px}
        .avatar{width:38px;height:38px;border-radius:12px;background:#edf3ff;color:#173f83;display:grid;place-items:center;font-weight:900}.identity{flex:1;display:grid;gap:3px}.identity small{color:#64748b}.role{font-size:12px;background:#f8fafc;border:1px solid #e2e8f0;padding:6px 9px;border-radius:9px;text-transform:capitalize}
      `}</style>
    </main>;
  } catch(error) {
    if(error instanceof Error && error.message==="COMPANY_ACCESS_DENIED") notFound();
    throw error;
  }
}
