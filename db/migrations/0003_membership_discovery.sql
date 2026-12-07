-- Resolve a signed-in user's company list without exposing other tenants.
-- app.user_id contains the authenticated identity subject (text), not the internal UUID.
CREATE OR REPLACE FUNCTION app_current_user_id()
RETURNS TEXT
LANGUAGE SQL
STABLE
AS $$
  SELECT NULLIF(current_setting('app.user_id', true), '')
$$;

CREATE POLICY company_memberships_self_read ON company_memberships
  FOR SELECT
  USING (
    user_id IN (
      SELECT id FROM app_users WHERE auth_subject = app_current_user_id()
    )
  );

CREATE POLICY companies_member_read ON companies
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1
      FROM company_memberships m
      JOIN app_users u ON u.id = m.user_id
      WHERE m.company_id = companies.id
        AND u.auth_subject = app_current_user_id()
        AND m.is_active = TRUE
    )
  );
