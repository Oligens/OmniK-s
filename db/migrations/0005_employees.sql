-- OmniKès 0005: employee directory
CREATE TABLE IF NOT EXISTS employees (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES companies(id),
  employee_code TEXT,
  full_name TEXT NOT NULL,
  job_title TEXT,
  phone TEXT,
  email TEXT,
  salary NUMERIC(19,4) NOT NULL DEFAULT 0 CHECK (salary >= 0),
  currency_code CHAR(3) NOT NULL DEFAULT 'HTG' REFERENCES currencies(code),
  employment_status TEXT NOT NULL DEFAULT 'active' CHECK (employment_status IN ('active','inactive','on_leave','terminated')),
  hired_at DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (company_id,id),
  UNIQUE (company_id,employee_code)
);
CREATE INDEX IF NOT EXISTS employees_company_status_idx ON employees(company_id,employment_status,full_name);
ALTER TABLE employees ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_employees_policy ON employees
  USING (company_id = app_current_company_id())
  WITH CHECK (company_id = app_current_company_id());
ALTER TABLE employees FORCE ROW LEVEL SECURITY;