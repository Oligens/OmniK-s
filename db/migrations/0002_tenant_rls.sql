-- Tenant isolation baseline.
-- The trusted server must set app.company_id transaction-locally only after
-- authenticating the user and verifying an active company_memberships row.
-- Example: SELECT set_config('app.company_id', '<uuid>', true);
-- Do not allow clients to connect directly with the application DB role.

CREATE OR REPLACE FUNCTION app_current_company_id()
RETURNS UUID
LANGUAGE SQL
STABLE
AS $$
  SELECT NULLIF(current_setting('app.company_id', true), '')::UUID
$$;

ALTER TABLE companies ENABLE ROW LEVEL SECURITY;
ALTER TABLE company_memberships ENABLE ROW LEVEL SECURITY;
ALTER TABLE locations ENABLE ROW LEVEL SECURITY;
ALTER TABLE fiscal_years ENABLE ROW LEVEL SECURITY;
ALTER TABLE accounting_periods ENABLE ROW LEVEL SECURITY;
ALTER TABLE accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE journals ENABLE ROW LEVEL SECURITY;
ALTER TABLE customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE suppliers ENABLE ROW LEVEL SECURITY;
ALTER TABLE product_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE warehouses ENABLE ROW LEVEL SECURITY;
ALTER TABLE cash_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE sales ENABLE ROW LEVEL SECURITY;
ALTER TABLE sale_lines ENABLE ROW LEVEL SECURITY;
ALTER TABLE customer_payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE purchases ENABLE ROW LEVEL SECURITY;
ALTER TABLE purchase_lines ENABLE ROW LEVEL SECURITY;
ALTER TABLE supplier_payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE stock_movements ENABLE ROW LEVEL SECURITY;
ALTER TABLE journal_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE journal_entry_lines ENABLE ROW LEVEL SECURITY;
ALTER TABLE idempotency_keys ENABLE ROW LEVEL SECURITY;
ALTER TABLE sync_operations ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY tenant_company_policy ON companies
  USING (id = app_current_company_id())
  WITH CHECK (id = app_current_company_id());

CREATE POLICY tenant_memberships_policy ON company_memberships
  USING (company_id = app_current_company_id())
  WITH CHECK (company_id = app_current_company_id());

CREATE POLICY tenant_locations_policy ON locations
  USING (company_id = app_current_company_id())
  WITH CHECK (company_id = app_current_company_id());

CREATE POLICY tenant_fiscal_years_policy ON fiscal_years
  USING (company_id = app_current_company_id())
  WITH CHECK (company_id = app_current_company_id());

CREATE POLICY tenant_periods_policy ON accounting_periods
  USING (company_id = app_current_company_id())
  WITH CHECK (company_id = app_current_company_id());

CREATE POLICY tenant_accounts_policy ON accounts
  USING (company_id = app_current_company_id())
  WITH CHECK (company_id = app_current_company_id());

CREATE POLICY tenant_journals_policy ON journals
  USING (company_id = app_current_company_id())
  WITH CHECK (company_id = app_current_company_id());

CREATE POLICY tenant_customers_policy ON customers
  USING (company_id = app_current_company_id())
  WITH CHECK (company_id = app_current_company_id());

CREATE POLICY tenant_suppliers_policy ON suppliers
  USING (company_id = app_current_company_id())
  WITH CHECK (company_id = app_current_company_id());

CREATE POLICY tenant_categories_policy ON product_categories
  USING (company_id = app_current_company_id())
  WITH CHECK (company_id = app_current_company_id());

CREATE POLICY tenant_products_policy ON products
  USING (company_id = app_current_company_id())
  WITH CHECK (company_id = app_current_company_id());

CREATE POLICY tenant_warehouses_policy ON warehouses
  USING (company_id = app_current_company_id())
  WITH CHECK (company_id = app_current_company_id());

CREATE POLICY tenant_cash_sessions_policy ON cash_sessions
  USING (company_id = app_current_company_id())
  WITH CHECK (company_id = app_current_company_id());

CREATE POLICY tenant_sales_policy ON sales
  USING (company_id = app_current_company_id())
  WITH CHECK (company_id = app_current_company_id());

CREATE POLICY tenant_sale_lines_policy ON sale_lines
  USING (company_id = app_current_company_id())
  WITH CHECK (company_id = app_current_company_id());

CREATE POLICY tenant_customer_payments_policy ON customer_payments
  USING (company_id = app_current_company_id())
  WITH CHECK (company_id = app_current_company_id());

CREATE POLICY tenant_purchases_policy ON purchases
  USING (company_id = app_current_company_id())
  WITH CHECK (company_id = app_current_company_id());

CREATE POLICY tenant_purchase_lines_policy ON purchase_lines
  USING (company_id = app_current_company_id())
  WITH CHECK (company_id = app_current_company_id());

CREATE POLICY tenant_supplier_payments_policy ON supplier_payments
  USING (company_id = app_current_company_id())
  WITH CHECK (company_id = app_current_company_id());

CREATE POLICY tenant_stock_movements_policy ON stock_movements
  USING (company_id = app_current_company_id())
  WITH CHECK (company_id = app_current_company_id());

CREATE POLICY tenant_journal_entries_policy ON journal_entries
  USING (company_id = app_current_company_id())
  WITH CHECK (company_id = app_current_company_id());

CREATE POLICY tenant_journal_lines_policy ON journal_entry_lines
  USING (company_id = app_current_company_id())
  WITH CHECK (company_id = app_current_company_id());

CREATE POLICY tenant_idempotency_policy ON idempotency_keys
  USING (company_id = app_current_company_id())
  WITH CHECK (company_id = app_current_company_id());

CREATE POLICY tenant_sync_policy ON sync_operations
  USING (company_id = app_current_company_id())
  WITH CHECK (company_id = app_current_company_id());

CREATE POLICY tenant_audit_policy ON audit_logs
  USING (company_id = app_current_company_id())
  WITH CHECK (company_id = app_current_company_id());

-- FORCE RLS so table owners are also subject to policies. The deployment role
-- must still be separated from the migration owner and must not have BYPASSRLS.
ALTER TABLE companies FORCE ROW LEVEL SECURITY;
ALTER TABLE company_memberships FORCE ROW LEVEL SECURITY;
ALTER TABLE locations FORCE ROW LEVEL SECURITY;
ALTER TABLE fiscal_years FORCE ROW LEVEL SECURITY;
ALTER TABLE accounting_periods FORCE ROW LEVEL SECURITY;
ALTER TABLE accounts FORCE ROW LEVEL SECURITY;
ALTER TABLE journals FORCE ROW LEVEL SECURITY;
ALTER TABLE customers FORCE ROW LEVEL SECURITY;
ALTER TABLE suppliers FORCE ROW LEVEL SECURITY;
ALTER TABLE product_categories FORCE ROW LEVEL SECURITY;
ALTER TABLE products FORCE ROW LEVEL SECURITY;
ALTER TABLE warehouses FORCE ROW LEVEL SECURITY;
ALTER TABLE cash_sessions FORCE ROW LEVEL SECURITY;
ALTER TABLE sales FORCE ROW LEVEL SECURITY;
ALTER TABLE sale_lines FORCE ROW LEVEL SECURITY;
ALTER TABLE customer_payments FORCE ROW LEVEL SECURITY;
ALTER TABLE purchases FORCE ROW LEVEL SECURITY;
ALTER TABLE purchase_lines FORCE ROW LEVEL SECURITY;
ALTER TABLE supplier_payments FORCE ROW LEVEL SECURITY;
ALTER TABLE stock_movements FORCE ROW LEVEL SECURITY;
ALTER TABLE journal_entries FORCE ROW LEVEL SECURITY;
ALTER TABLE journal_entry_lines FORCE ROW LEVEL SECURITY;
ALTER TABLE idempotency_keys FORCE ROW LEVEL SECURITY;
ALTER TABLE sync_operations FORCE ROW LEVEL SECURITY;
ALTER TABLE audit_logs FORCE ROW LEVEL SECURITY;
