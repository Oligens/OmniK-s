import type { PoolClient } from "pg";
import { pool } from "@/lib/db";
import { withTenantContext } from "@/lib/tenant";

export const DEMO_COMPANY_ID = process.env.OMNIKES_DEMO_COMPANY_ID || "11111111-1111-4111-8111-111111111111";
export const DEMO_USER_ID = "22222222-2222-4222-8222-222222222222";
export const DEMO_AUTH_SUBJECT = "omnikes-open-demo";

export async function ensureDemoTenant() {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query("SELECT set_config('app.company_id',$1,true), set_config('app.user_id',$2,true)", [DEMO_COMPANY_ID, DEMO_AUTH_SUBJECT]);
    await client.query(
      `INSERT INTO companies (id,legal_name,trade_name,slug,functional_currency_code)
       VALUES ($1,'OmniKès Démonstration','OmniKès','omnikes-demo','HTG')
       ON CONFLICT (id) DO NOTHING`, [DEMO_COMPANY_ID]
    );
    await client.query(
      `INSERT INTO app_users (id,auth_subject,email,full_name)
       VALUES ($1,$2,'demo@omnikes.local','Utilisateur démonstration')
       ON CONFLICT (id) DO NOTHING`, [DEMO_USER_ID, DEMO_AUTH_SUBJECT]
    );
    await client.query(
      `INSERT INTO company_memberships (company_id,user_id,role,is_active)
       VALUES ($1,$2,'owner',true) ON CONFLICT (company_id,user_id) DO NOTHING`,
      [DEMO_COMPANY_ID, DEMO_USER_ID]
    );
    await client.query(
      `INSERT INTO locations (company_id,code,name,address,is_default)
       VALUES ($1,'MAIN','Établissement principal','Haïti',true)
       ON CONFLICT (company_id,code) DO NOTHING`, [DEMO_COMPANY_ID]
    );
    const location = await client.query("SELECT id FROM locations WHERE company_id=$1 AND code='MAIN' LIMIT 1",[DEMO_COMPANY_ID]);
    const locationId = location.rows[0].id as string;
    await client.query(
      `INSERT INTO warehouses (company_id,location_id,code,name)
       VALUES ($1,$2,'MAIN','Entrepôt principal')
       ON CONFLICT (company_id,code) DO NOTHING`, [DEMO_COMPANY_ID,locationId]
    );
    const year = new Date().getFullYear();
    const start = `${year}-01-01`, end = `${year}-12-31`;
    await client.query(
      `INSERT INTO fiscal_years (company_id,name,starts_on,ends_on)
       VALUES ($1,$2,$3,$4) ON CONFLICT (company_id,name) DO NOTHING`,
      [DEMO_COMPANY_ID,String(year),start,end]
    );
    const fy = await client.query("SELECT id FROM fiscal_years WHERE company_id=$1 AND name=$2 LIMIT 1",[DEMO_COMPANY_ID,String(year)]);
    await client.query(
      `INSERT INTO accounting_periods (company_id,fiscal_year_id,name,starts_on,ends_on)
       VALUES ($1,$2,$3,$4,$5) ON CONFLICT (company_id,fiscal_year_id,name) DO NOTHING`,
      [DEMO_COMPANY_ID,fy.rows[0].id,`Année ${year}`,start,end]
    );
    const accounts = [
      ["1000","Caisse","asset","debit"],["1100","Clients","asset","debit"],
      ["1200","Stocks","asset","debit"],["2000","Fournisseurs","liability","credit"],
      ["3000","Capital","equity","credit"],["4000","Ventes","income","credit"],
      ["5000","Achats et charges","expense","debit"]
    ];
    for (const a of accounts) await client.query(
      `INSERT INTO accounts (company_id,code,name,account_type,normal_balance)
       VALUES ($1,$2,$3,$4,$5) ON CONFLICT (company_id,code) DO NOTHING`,
      [DEMO_COMPANY_ID,...a]
    );
    const journals = [["VT","Journal des ventes","sales"],["AC","Journal des achats","purchases"],["CA","Journal de caisse","cash"],["OD","Opérations diverses","general"]];
    for (const j of journals) await client.query(
      `INSERT INTO journals (company_id,code,name,journal_type)
       VALUES ($1,$2,$3,$4) ON CONFLICT (company_id,code) DO NOTHING`,
      [DEMO_COMPANY_ID,...j]
    );
    await client.query(
      `INSERT INTO cash_sessions (company_id,location_id,opened_by,currency_code,opening_amount,status)
       SELECT $1,$2,$3,'HTG',0,'open'
       WHERE NOT EXISTS (SELECT 1 FROM cash_sessions WHERE company_id=$1 AND status='open')`,
      [DEMO_COMPANY_ID,locationId,DEMO_USER_ID]
    );
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally { client.release(); }
}

export async function withDemoTenant<T>(work: (client: PoolClient) => Promise<T>): Promise<T> {
  await ensureDemoTenant();
  return withTenantContext(DEMO_AUTH_SUBJECT, DEMO_COMPANY_ID, work);
}
