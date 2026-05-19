-- Phase 3: Multi-tenant company isolation
ALTER TABLE finance.document_analyses
    ADD COLUMN IF NOT EXISTS company_id VARCHAR(100) NOT NULL DEFAULT 'default';

CREATE INDEX IF NOT EXISTS idx_document_analyses_company_id
    ON finance.document_analyses(company_id);
