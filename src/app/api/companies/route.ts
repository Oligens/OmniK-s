import { randomUUID } from "node:crypto";
import { z } from "zod";
import { auth } from "@/lib/auth/server";
import { pool } from "@/lib/db";

const createCompanySchema = z.object({
  legalName: z.string().trim().min(2).max(180),
  tradeName: z.string().trim().max(180).optional(),
  currency: z.enum(["HTG", "USD"]).default("HTG"),
  locationName: z.string().trim().min(2).max(120),
});

function slugify(value: string) {
  return value.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 48);
}

export async function POST(request: Request) {
  const { data: session } = await auth.getSession();
  if (!session?.user) return Response.json({ error: "Non authentifié." }, { status: 401 });

  const parsed = createCompanySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Données invalides.", details: parsed.error.flatten() }, { status: 400 });

  const user = session.user;
  const client = await pool.connect();
  const companyId = randomUUID();
  const locationId = randomUUID();
  const userId = randomUUID();
  const slugBase = slugify(parsed.data.legalName) || "entreprise";
  const slug = `${slugBase}-${companyId.slice(0, 8)}`;

  try {
    await client.query("BEGIN");
    await client.query("SELECT set_config('app.user_id', $1, true)", [user.id]);
    await client.query("SELECT set_config('app.company_id', $1, true)", [companyId]);

    await client.query(
      `INSERT INTO companies (id, legal_name, trade_name, slug, functional_currency_code)
       VALUES ($1,$2,$3,$4,$5)`,
      [companyId, parsed.data.legalName, parsed.data.tradeName || null, slug, parsed.data.currency],
    );

    await client.query(
      `INSERT INTO app_users (id, auth_subject, email, full_name)
       VALUES ($1,$2,$3,$4)
       ON CONFLICT (auth_subject) DO UPDATE SET email = EXCLUDED.email,
       full_name = COALESCE(EXCLUDED.full_name, app_users.full_name), updated_at = now()`,
      [userId, user.id, user.email, user.name || null],
    );

    const appUser = await client.query("SELECT id FROM app_users WHERE auth_subject = $1", [user.id]);
    const internalUserId = appUser.rows[0].id as string;

    await client.query(
      "INSERT INTO company_memberships (company_id,user_id,role) VALUES ($1,$2,'owner')",
      [companyId, internalUserId],
    );
    await client.query(
      `INSERT INTO locations (id,company_id,code,name,is_default)
       VALUES ($1,$2,'MAIN',$3,true)`,
      [locationId, companyId, parsed.data.locationName],
    );
    await client.query(
      `INSERT INTO warehouses (company_id,location_id,code,name)
       VALUES ($1,$2,'MAIN','Entrepôt principal')`,
      [companyId, locationId],
    );

    await client.query("COMMIT");
    return Response.json({ companyId, slug }, { status: 201 });
  } catch (error) {
    await client.query("ROLLBACK");
    console.error("company_onboarding_failed", error);
    return Response.json({ error: "Impossible de créer l'entreprise pour le moment." }, { status: 500 });
  } finally {
    client.release();
  }
}
