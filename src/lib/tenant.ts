import type { PoolClient } from "pg";
import { pool } from "@/lib/db";

export type TenantRole =
  | "owner" | "admin" | "accountant" | "supervisor"
  | "cashier" | "seller" | "stock_manager" | "viewer";

export async function withUserContext<T>(
  authSubject: string,
  work: (client: PoolClient) => Promise<T>,
): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query("SELECT set_config('app.user_id', $1, true)", [authSubject]);
    const result = await work(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

export async function withTenantContext<T>(
  authSubject: string,
  companyId: string,
  work: (client: PoolClient) => Promise<T>,
): Promise<T> {
  return withUserContext(authSubject, async (client) => {
    await client.query("SELECT set_config('app.company_id', $1, true)", [companyId]);
    const membership = await client.query(
      `SELECT 1 FROM company_memberships m
       JOIN app_users u ON u.id=m.user_id
       WHERE m.company_id=$1 AND u.auth_subject=$2 AND m.is_active=true`,
      [companyId, authSubject],
    );
    if (membership.rowCount !== 1) throw new Error("COMPANY_ACCESS_DENIED");
    return work(client);
  });
}
