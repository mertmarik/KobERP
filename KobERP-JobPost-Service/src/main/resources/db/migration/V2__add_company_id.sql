-- Phase 3: Multi-tenant company isolation
ALTER TABLE jobpost.job_posts
    ADD COLUMN IF NOT EXISTS company_id VARCHAR(100) NOT NULL DEFAULT 'default';
ALTER TABLE jobpost.job_applications
    ADD COLUMN IF NOT EXISTS company_id VARCHAR(100) NOT NULL DEFAULT 'default';

CREATE INDEX IF NOT EXISTS idx_job_posts_company_id        ON jobpost.job_posts(company_id);
CREATE INDEX IF NOT EXISTS idx_job_applications_company_id ON jobpost.job_applications(company_id);
