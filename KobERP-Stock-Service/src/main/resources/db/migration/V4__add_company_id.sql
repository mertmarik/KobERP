-- Phase 3: Multi-tenant company isolation
ALTER TABLE stock.stock_items      ADD COLUMN IF NOT EXISTS company_id VARCHAR(100) NOT NULL DEFAULT 'default';
ALTER TABLE stock.stock_movements  ADD COLUMN IF NOT EXISTS company_id VARCHAR(100) NOT NULL DEFAULT 'default';
ALTER TABLE stock.stock_counts     ADD COLUMN IF NOT EXISTS company_id VARCHAR(100) NOT NULL DEFAULT 'default';
ALTER TABLE stock.stock_count_items ADD COLUMN IF NOT EXISTS company_id VARCHAR(100) NOT NULL DEFAULT 'default';

CREATE INDEX IF NOT EXISTS idx_stock_items_company_id      ON stock.stock_items(company_id);
CREATE INDEX IF NOT EXISTS idx_stock_movements_company_id  ON stock.stock_movements(company_id);
CREATE INDEX IF NOT EXISTS idx_stock_counts_company_id     ON stock.stock_counts(company_id);
