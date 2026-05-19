-- Phase 3: Multi-tenant company isolation
ALTER TABLE employee.employees
    ADD COLUMN IF NOT EXISTS company_id VARCHAR(100) NOT NULL DEFAULT 'default';

CREATE INDEX IF NOT EXISTS idx_employees_company_id
    ON employee.employees(company_id);
