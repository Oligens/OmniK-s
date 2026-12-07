import { z } from "zod";
import { auth } from "@/lib/auth/server";
import { withTenantContext } from "@/lib/tenant";

const roleSchema = z.enum(["admin","accountant","supervisor","cashier","seller","stock_manager","viewer"]);

export async function POST(
  request: Request,
  context: { params: Promise<{ companyId: string }> },
) {
  const { data: session } = await auth.getSession();
  if (!session?.user) return Response.json({ error: "Non authentifié." }, { status: 401 });
  const { companyId } = await context.params;
  const body = z.object({ email: z.string().email(), role: roleSchema }).safeParse(await request.json().catch(() => null));
  if (!body.success) return Response.json({ error: "Adresse e-mail ou rôle invalide." }, { status: 400 });

  try {
    const result = await withTenantContext(session.user.id, companyId, async (client) => {
      const actor = await client.query(
        `SELECT m.role FROM company_memberships m JOIN app_users u ON u.id=m.user_id
         WHERE m.company_id=$1 AND u.auth_subject=$2 AND m.is_active=true`,
        [companyId,session.user.id],
      );
      if (!["owner","admin"].includes(actor.rows[0]?.role)) throw new Error("FORBIDDEN");
      if (body.data.role === "admin" && actor.rows[0].role !== "owner") throw new Error("FORBIDDEN");

      const target = await client.query("SELECT id FROM app_users WHERE lower(email)=lower($1) AND is_active=true", [body.data.email]);
      if (!target.rowCount) throw new Error("USER_NOT_FOUND");
      await client.query(
        `INSERT INTO company_memberships(company_id,user_id,role,is_active)
         VALUES($1,$2,$3,true)
         ON CONFLICT(company_id,user_id) DO UPDATE SET role=EXCLUDED.role,is_active=true`,
        [companyId,target.rows[0].id,body.data.role],
      );
      return { added: true };
    });
    return Response.json(result,{status:201});
  } catch (error) {
    const code = error instanceof Error ? error.message : "";
    if (code === "COMPANY_ACCESS_DENIED" || code === "FORBIDDEN") return Response.json({error:"Vous n'avez pas les droits nécessaires."},{status:403});
    if (code === "USER_NOT_FOUND") return Response.json({error:"Aucun compte OmniKès actif ne correspond à cet e-mail."},{status:404});
    console.error("company_member_add_failed",error);
    return Response.json({error:"Impossible d'ajouter ce membre."},{status:500});
  }
}
