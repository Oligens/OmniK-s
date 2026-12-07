import type { PoolClient } from "pg";
import { pool } from "@/lib/db";

export type TenantRole =
  | "owner"
  | "admin"
  | "accountant"
  | "supervisor"
  | "cashier"
  | "seller"
  | "stock_manager"
  | "viewer";

export async function withUserContext<T>(
  userId: string,
  work: (client: PoolClient) => Promise<T>,
): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query("SELECT set_config('app.user_id', $1, true)", [userId]);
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
  userId: string,
  companyId: string,
  work: (client: PoolClient) => Promise<T>,
): Promise<T> {
  return withUserContext(userId, async (client) => {
    await client.query("SELECT set_config('app.company_id', $1, true)", [companyId]);
    const membership = await client.query(
      "SELECT 1 FROM company_memberships WHERE company_id = $1 AND user_id = $2 AND is_active = true",
      [companyId, userId],
    );
    if (membership.rowCount !== 1) throw new Error("COMPANY_ACCESS_DENIED");
    return work(client);
  });
}
