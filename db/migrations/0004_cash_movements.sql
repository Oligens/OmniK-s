-- OmniKès 0004: explicit cash register movements
BEGIN;

CREATE TABLE IF NOT EXISTS cash_movements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES companies(id),
  cash_session_id UUID NOT NULL,
  direction TEXT NOT NULL CHECK (direction IN ('in','out')),
  movement_type TEXT NOT NULL CHECK (movement_type IN ('sale_receipt','customer_payment','supplier_payment','expense','deposit','withdrawal','opening','adjustment')),
  description TEXT NOT NULL,
  reference TEXT,
  payment_method TEXT NOT NULL DEFAULT 'cash' CHECK (payment_method IN ('cash','bank_transfer','card','mobile_money','cheque','other')),
  currency_code CHAR(3) NOT NULL REFERENCES currencies(code),
  amount NUMERIC(19,4) NOT NULL CHECK (amount > 0),
  source_type TEXT,
  source_id UUID,
  occurred_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by UUID NOT NULL REFERENCES app_users(id),
  FOREIGN KEY (company_id,cash_session_id) REFERENCES cash_sessions(company_id,id),
  UNIQUE (company_id,id)
);

CREATE INDEX IF NOT EXISTS cash_movements_session_date_idx
  ON cash_movements(company_id,cash_session_id,occurred_at DESC);

ALTER TABLE cash_movements ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_cash_movements_policy ON cash_movements
  USING (company_id = app_current_company_id())
  WITH CHECK (company_id = app_current_company_id());
ALTER TABLE cash_movements FORCE ROW LEVEL SECURITY;

COMMIT;
