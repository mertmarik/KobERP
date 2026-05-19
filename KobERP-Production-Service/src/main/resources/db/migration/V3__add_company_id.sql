-- Phase 3: Multi-tenant company isolation
ALTER TABLE production.boms                  ADD COLUMN IF NOT EXISTS company_id VARCHAR(100) NOT NULL DEFAULT 'default';
ALTER TABLE production.production_orders     ADD COLUMN IF NOT EXISTS company_id VARCHAR(100) NOT NULL DEFAULT 'default';
ALTER TABLE production.workstations          ADD COLUMN IF NOT EXISTS company_id VARCHAR(100) NOT NULL DEFAULT 'default';
ALTER TABLE production.production_costs      ADD COLUMN IF NOT EXISTS company_id VARCHAR(100) NOT NULL DEFAULT 'default';

CREATE INDEX IF NOT EXISTS idx_boms_company_id              ON production.boms(company_id);
CREATE INDEX IF NOT EXISTS idx_production_orders_company_id ON production.production_orders(company_id);
CREATE INDEX IF NOT EXISTS idx_workstations_company_id      ON production.workstations(company_id);
