-- OmniKès — PostgreSQL initial schema
-- Target: PostgreSQL 15+ (Neon compatible)
-- Apply through a migration runner. Review fiscal/tax configuration with a local accountant.
BEGIN;

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE currencies (
  code CHAR(3) PRIMARY KEY,
  name TEXT NOT NULL,
  symbol TEXT NOT NULL,
  decimal_places SMALLINT NOT NULL DEFAULT 2 CHECK (decimal_places BETWEEN 0 AND 4),
  is_active BOOLEAN NOT NULL DEFAULT TRUE
);

INSERT INTO currencies(code,name,symbol,decimal_places) VALUES
 ('HTG','Gourde haïtienne','G',2),
 ('USD','US Dollar','$',2)
ON CONFLICT (code) DO NOTHING;

CREATE TABLE companies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  legal_name TEXT NOT NULL,
  trade_name TEXT,
  slug TEXT NOT NULL UNIQUE,
  tax_identifier TEXT,
  functional_currency_code CHAR(3) NOT NULL REFERENCES currencies(code),
  timezone TEXT NOT NULL DEFAULT 'America/Port-au-Prince',
  fiscal_year_start_month SMALLINT NOT NULL DEFAULT 10 CHECK (fiscal_year_start_month BETWEEN 1 AND 12),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (id, functional_currency_code)
);

CREATE TABLE app_users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  auth_subject TEXT NOT NULL UNIQUE,
  email TEXT NOT NULL,
  full_name TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE company_memberships (
  company_id UUID NOT NULL REFERENCES companies(id),
  user_id UUID NOT NULL REFERENCES app_users(id),
  role TEXT NOT NULL CHECK (role IN ('owner','admin','accountant','supervisor','cashier','seller','stock_manager','viewer')),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (company_id,user_id)
);

-- One initial location per company is an application onboarding rule.
-- The relational model deliberately supports multiple locations later.
CREATE TABLE locations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES companies(id),
  code TEXT NOT NULL,
  name TEXT NOT NULL,
  address TEXT,
  phone TEXT,
  is_default BOOLEAN NOT NULL DEFAULT FALSE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (company_id,id),
  UNIQUE (company_id,code)
);

CREATE TABLE fiscal_years (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES companies(id),
  name TEXT NOT NULL,
  starts_on DATE NOT NULL,
  ends_on DATE NOT NULL,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open','closed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (ends_on >= starts_on),
  UNIQUE (company_id,id),
  UNIQUE (company_id,name)
);

CREATE TABLE accounting_periods (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES companies(id),
  fiscal_year_id UUID NOT NULL,
  name TEXT NOT NULL,
  starts_on DATE NOT NULL,
  ends_on DATE NOT NULL,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open','closed','locked')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (ends_on >= starts_on),
  UNIQUE (company_id,id),
  UNIQUE (company_id,fiscal_year_id,name),
  FOREIGN KEY (company_id,fiscal_year_id) REFERENCES fiscal_years(company_id,id)
);

CREATE TABLE accounts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES companies(id),
  parent_account_id UUID,
  code TEXT NOT NULL,
  name TEXT NOT NULL,
  account_type TEXT NOT NULL CHECK (account_type IN ('asset','liability','equity','income','expense')),
  normal_balance TEXT NOT NULL CHECK (normal_balance IN ('debit','credit')),
  is_control_account BOOLEAN NOT NULL DEFAULT FALSE,
  allow_manual_posting BOOLEAN NOT NULL DEFAULT TRUE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (company_id,id),
  UNIQUE (company_id,code),
  FOREIGN KEY (company_id,parent_account_id) REFERENCES accounts(company_id,id)
);

CREATE TABLE journals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES companies(id),
  code TEXT NOT NULL,
  name TEXT NOT NULL,
  journal_type TEXT NOT NULL CHECK (journal_type IN ('sales','purchases','cash','bank','general','inventory')),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  UNIQUE (company_id,id),
  UNIQUE (company_id,code)
);

CREATE TABLE customers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES companies(id),
  customer_code TEXT,
  display_name TEXT NOT NULL,
  phone TEXT,
  email TEXT,
  billing_address TEXT,
  credit_limit NUMERIC(19,4) NOT NULL DEFAULT 0 CHECK (credit_limit >= 0),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (company_id,id),
  UNIQUE (company_id,customer_code)
);

CREATE TABLE suppliers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES companies(id),
  supplier_code TEXT,
  display_name TEXT NOT NULL,
  phone TEXT,
  email TEXT,
  address TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (company_id,id),
  UNIQUE (company_id,supplier_code)
);

CREATE TABLE product_categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES companies(id),
  parent_id UUID,
  name TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  UNIQUE (company_id,id),
  FOREIGN KEY (company_id,parent_id) REFERENCES product_categories(company_id,id)
);

CREATE TABLE products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES companies(id),
  category_id UUID,
  sku TEXT,
  barcode TEXT,
  name TEXT NOT NULL,
  description TEXT,
  unit_code TEXT NOT NULL DEFAULT 'unit',
  product_type TEXT NOT NULL DEFAULT 'stockable' CHECK (product_type IN ('stockable','service','non_stock')),
  sale_price NUMERIC(19,4) NOT NULL DEFAULT 0 CHECK (sale_price >= 0),
  purchase_cost NUMERIC(19,4) NOT NULL DEFAULT 0 CHECK (purchase_cost >= 0),
  tax_rate NUMERIC(9,6) NOT NULL DEFAULT 0 CHECK (tax_rate BETWEEN 0 AND 1),
  track_inventory BOOLEAN NOT NULL DEFAULT TRUE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (company_id,id),
  UNIQUE (company_id,sku),
  UNIQUE (company_id,barcode),
  FOREIGN KEY (company_id,category_id) REFERENCES product_categories(company_id,id)
);

CREATE TABLE warehouses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES companies(id),
  location_id UUID NOT NULL,
  code TEXT NOT NULL,
  name TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  UNIQUE (company_id,id),
  UNIQUE (company_id,code),
  FOREIGN KEY (company_id,location_id) REFERENCES locations(company_id,id)
);

CREATE TABLE cash_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES companies(id),
  location_id UUID NOT NULL,
  opened_by UUID NOT NULL REFERENCES app_users(id),
  closed_by UUID REFERENCES app_users(id),
  currency_code CHAR(3) NOT NULL REFERENCES currencies(code),
  opening_amount NUMERIC(19,4) NOT NULL DEFAULT 0 CHECK (opening_amount >= 0),
  expected_closing_amount NUMERIC(19,4),
  counted_closing_amount NUMERIC(19,4),
  opened_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  closed_at TIMESTAMPTZ,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open','closed','reconciled')),
  UNIQUE (company_id,id),
  FOREIGN KEY (company_id,location_id) REFERENCES locations(company_id,id),
  CHECK ((status = 'open' AND closed_at IS NULL) OR (status <> 'open' AND closed_at IS NOT NULL))
);

CREATE TABLE sales (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES companies(id),
  location_id UUID NOT NULL,
  customer_id UUID,
  cash_session_id UUID,
  document_number TEXT NOT NULL,
  currency_code CHAR(3) NOT NULL REFERENCES currencies(code),
  exchange_rate NUMERIC(19,8) NOT NULL DEFAULT 1 CHECK (exchange_rate > 0),
  subtotal NUMERIC(19,4) NOT NULL DEFAULT 0 CHECK (subtotal >= 0),
  discount_total NUMERIC(19,4) NOT NULL DEFAULT 0 CHECK (discount_total >= 0),
  tax_total NUMERIC(19,4) NOT NULL DEFAULT 0 CHECK (tax_total >= 0),
  grand_total NUMERIC(19,4) NOT NULL DEFAULT 0 CHECK (grand_total >= 0),
  functional_total NUMERIC(19,4) NOT NULL DEFAULT 0 CHECK (functional_total >= 0),
  amount_paid NUMERIC(19,4) NOT NULL DEFAULT 0 CHECK (amount_paid >= 0),
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','posted','cancelled')),
  sold_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by UUID NOT NULL REFERENCES app_users(id),
  posted_at TIMESTAMPTZ,
  notes TEXT,
  UNIQUE (company_id,id),
  UNIQUE (company_id,document_number),
  FOREIGN KEY (company_id,location_id) REFERENCES locations(company_id,id),
  FOREIGN KEY (company_id,customer_id) REFERENCES customers(company_id,id),
  FOREIGN KEY (company_id,cash_session_id) REFERENCES cash_sessions(company_id,id),
  CHECK (amount_paid <= grand_total)
);

CREATE TABLE sale_lines (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES companies(id),
  sale_id UUID NOT NULL,
  product_id UUID NOT NULL,
  description TEXT NOT NULL,
  quantity NUMERIC(19,4) NOT NULL CHECK (quantity > 0),
  unit_price NUMERIC(19,4) NOT NULL CHECK (unit_price >= 0),
  discount_amount NUMERIC(19,4) NOT NULL DEFAULT 0 CHECK (discount_amount >= 0),
  tax_amount NUMERIC(19,4) NOT NULL DEFAULT 0 CHECK (tax_amount >= 0),
  line_total NUMERIC(19,4) NOT NULL CHECK (line_total >= 0),
  UNIQUE (company_id,id),
  FOREIGN KEY (company_id,sale_id) REFERENCES sales(company_id,id),
  FOREIGN KEY (company_id,product_id) REFERENCES products(company_id,id)
);

CREATE TABLE customer_payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES companies(id),
  customer_id UUID NOT NULL,
  sale_id UUID,
  cash_session_id UUID,
  payment_number TEXT NOT NULL,
  payment_method TEXT NOT NULL CHECK (payment_method IN ('cash','bank_transfer','card','mobile_money','cheque','other')),
  currency_code CHAR(3) NOT NULL REFERENCES currencies(code),
  exchange_rate NUMERIC(19,8) NOT NULL DEFAULT 1 CHECK (exchange_rate > 0),
  amount NUMERIC(19,4) NOT NULL CHECK (amount > 0),
  functional_amount NUMERIC(19,4) NOT NULL CHECK (functional_amount > 0),
  status TEXT NOT NULL DEFAULT 'posted' CHECK (status IN ('draft','posted','reversed')),
  paid_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  received_by UUID NOT NULL REFERENCES app_users(id),
  UNIQUE (company_id,id),
  UNIQUE (company_id,payment_number),
  FOREIGN KEY (company_id,customer_id) REFERENCES customers(company_id,id),
  FOREIGN KEY (company_id,sale_id) REFERENCES sales(company_id,id),
  FOREIGN KEY (company_id,cash_session_id) REFERENCES cash_sessions(company_id,id)
);

CREATE TABLE purchases (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES companies(id),
  location_id UUID NOT NULL,
  supplier_id UUID NOT NULL,
  document_number TEXT NOT NULL,
  supplier_invoice_number TEXT,
  currency_code CHAR(3) NOT NULL REFERENCES currencies(code),
  exchange_rate NUMERIC(19,8) NOT NULL DEFAULT 1 CHECK (exchange_rate > 0),
  subtotal NUMERIC(19,4) NOT NULL DEFAULT 0 CHECK (subtotal >= 0),
  tax_total NUMERIC(19,4) NOT NULL DEFAULT 0 CHECK (tax_total >= 0),
  grand_total NUMERIC(19,4) NOT NULL DEFAULT 0 CHECK (grand_total >= 0),
  amount_paid NUMERIC(19,4) NOT NULL DEFAULT 0 CHECK (amount_paid >= 0),
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','posted','cancelled')),
  purchased_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by UUID NOT NULL REFERENCES app_users(id),
  posted_at TIMESTAMPTZ,
  UNIQUE (company_id,id),
  UNIQUE (company_id,document_number),
  FOREIGN KEY (company_id,location_id) REFERENCES locations(company_id,id),
  FOREIGN KEY (company_id,supplier_id) REFERENCES suppliers(company_id,id),
  CHECK (amount_paid <= grand_total)
);

CREATE TABLE purchase_lines (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES companies(id),
  purchase_id UUID NOT NULL,
  product_id UUID NOT NULL,
  description TEXT NOT NULL,
  quantity NUMERIC(19,4) NOT NULL CHECK (quantity > 0),
  unit_cost NUMERIC(19,4) NOT NULL CHECK (unit_cost >= 0),
  tax_amount NUMERIC(19,4) NOT NULL DEFAULT 0 CHECK (tax_amount >= 0),
  line_total NUMERIC(19,4) NOT NULL CHECK (line_total >= 0),
  UNIQUE (company_id,id),
  FOREIGN KEY (company_id,purchase_id) REFERENCES purchases(company_id,id),
  FOREIGN KEY (company_id,product_id) REFERENCES products(company_id,id)
);

CREATE TABLE supplier_payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES companies(id),
  supplier_id UUID NOT NULL,
  purchase_id UUID,
  payment_number TEXT NOT NULL,
  payment_method TEXT NOT NULL CHECK (payment_method IN ('cash','bank_transfer','card','mobile_money','cheque','other')),
  currency_code CHAR(3) NOT NULL REFERENCES currencies(code),
  exchange_rate NUMERIC(19,8) NOT NULL DEFAULT 1 CHECK (exchange_rate > 0),
  amount NUMERIC(19,4) NOT NULL CHECK (amount > 0),
  functional_amount NUMERIC(19,4) NOT NULL CHECK (functional_amount > 0),
  status TEXT NOT NULL DEFAULT 'posted' CHECK (status IN ('draft','posted','reversed')),
  paid_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  paid_by UUID NOT NULL REFERENCES app_users(id),
  UNIQUE (company_id,id),
  UNIQUE (company_id,payment_number),
  FOREIGN KEY (company_id,supplier_id) REFERENCES suppliers(company_id,id),
  FOREIGN KEY (company_id,purchase_id) REFERENCES purchases(company_id,id)
);

CREATE TABLE stock_movements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES companies(id),
  warehouse_id UUID NOT NULL,
  product_id UUID NOT NULL,
  movement_type TEXT NOT NULL CHECK (movement_type IN ('opening','purchase_receipt','sale_issue','customer_return','supplier_return','adjustment_in','adjustment_out','transfer_in','transfer_out')),
  quantity_delta NUMERIC(19,4) NOT NULL CHECK (quantity_delta <> 0),
  unit_cost NUMERIC(19,4) NOT NULL DEFAULT 0 CHECK (unit_cost >= 0),
  currency_code CHAR(3) NOT NULL REFERENCES currencies(code),
  source_type TEXT NOT NULL,
  source_id UUID NOT NULL,
  occurred_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by UUID NOT NULL REFERENCES app_users(id),
  UNIQUE (company_id,id),
  FOREIGN KEY (company_id,warehouse_id) REFERENCES warehouses(company_id,id),
  FOREIGN KEY (company_id,product_id) REFERENCES products(company_id,id)
);
CREATE INDEX stock_movements_balance_idx ON stock_movements(company_id,warehouse_id,product_id,occurred_at);

CREATE TABLE journal_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES companies(id),
  journal_id UUID NOT NULL,
  accounting_period_id UUID NOT NULL,
  entry_number TEXT NOT NULL,
  entry_date DATE NOT NULL,
  description TEXT NOT NULL,
  source_type TEXT,
  source_id UUID,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','posted','reversed')),
  currency_code CHAR(3) NOT NULL REFERENCES currencies(code),
  exchange_rate NUMERIC(19,8) NOT NULL DEFAULT 1 CHECK (exchange_rate > 0),
  created_by UUID NOT NULL REFERENCES app_users(id),
  posted_by UUID REFERENCES app_users(id),
  posted_at TIMESTAMPTZ,
  reversal_of_entry_id UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (company_id,id),
  UNIQUE (company_id,entry_number),
  FOREIGN KEY (company_id,journal_id) REFERENCES journals(company_id,id),
  FOREIGN KEY (company_id,accounting_period_id) REFERENCES accounting_periods(company_id,id),
  FOREIGN KEY (company_id,reversal_of_entry_id) REFERENCES journal_entries(company_id,id)
);

CREATE TABLE journal_entry_lines (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES companies(id),
  journal_entry_id UUID NOT NULL,
  account_id UUID NOT NULL,
  description TEXT,
  debit NUMERIC(19,4) NOT NULL DEFAULT 0 CHECK (debit >= 0),
  credit NUMERIC(19,4) NOT NULL DEFAULT 0 CHECK (credit >= 0),
  debit_functional NUMERIC(19,4) NOT NULL DEFAULT 0 CHECK (debit_functional >= 0),
  credit_functional NUMERIC(19,4) NOT NULL DEFAULT 0 CHECK (credit_functional >= 0),
  customer_id UUID,
  supplier_id UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (company_id,id),
  FOREIGN KEY (company_id,journal_entry_id) REFERENCES journal_entries(company_id,id),
  FOREIGN KEY (company_id,account_id) REFERENCES accounts(company_id,id),
  FOREIGN KEY (company_id,customer_id) REFERENCES customers(company_id,id),
  FOREIGN KEY (company_id,supplier_id) REFERENCES suppliers(company_id,id),
  CHECK ((debit = 0 AND credit > 0) OR (credit = 0 AND debit > 0)),
  CHECK ((debit_functional = 0 AND credit_functional > 0) OR (credit_functional = 0 AND debit_functional > 0))
);
CREATE INDEX journal_lines_account_idx ON journal_entry_lines(company_id,account_id);

CREATE TABLE idempotency_keys (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES companies(id),
  actor_user_id UUID NOT NULL REFERENCES app_users(id),
  idempotency_key TEXT NOT NULL,
  request_hash TEXT NOT NULL,
  response_status INTEGER,
  response_body JSONB,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (company_id,actor_user_id,idempotency_key)
);

CREATE TABLE sync_operations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES companies(id),
  actor_user_id UUID NOT NULL REFERENCES app_users(id),
  device_id TEXT NOT NULL,
  client_operation_id UUID NOT NULL,
  operation_type TEXT NOT NULL,
  payload JSONB NOT NULL,
  payload_hash TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'queued' CHECK (status IN ('queued','processing','applied','conflict','rejected')),
  server_entity_id UUID,
  result JSONB,
  received_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  processed_at TIMESTAMPTZ,
  UNIQUE (company_id,device_id,client_operation_id)
);
CREATE INDEX sync_operations_queue_idx ON sync_operations(company_id,status,received_at);

CREATE TABLE audit_logs (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  company_id UUID NOT NULL REFERENCES companies(id),
  actor_user_id UUID REFERENCES app_users(id),
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id UUID,
  before_data JSONB,
  after_data JSONB,
  ip_address INET,
  user_agent TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX audit_logs_entity_idx ON audit_logs(company_id,entity_type,entity_id,created_at);

-- NOTE: journal balancing (sum(debit_functional) = sum(credit_functional))
-- and accounting-period validation must be enforced by the posting service in
-- one database transaction. A later migration should add deferred constraint
-- triggers once the final posting workflow is implemented.
-- Posted financial documents and stock movements must be immutable at the
-- service layer; corrections are represented by reversal documents.

COMMIT;
