-- CV Analyses Table
-- Stores CV analysis results with job posting compatibility scores

CREATE TABLE IF NOT EXISTS erp.cv_analyses (
    id BIGSERIAL PRIMARY KEY,
    
    -- User information
    user_id VARCHAR(255) NOT NULL,
    user_email VARCHAR(255),
    
    -- Job posting information
    job_title VARCHAR(500) NOT NULL,
    job_description TEXT NOT NULL,
    job_requirements TEXT,
    company_name VARCHAR(255),
    
    -- CV information
    cv_url VARCHAR(1000) NOT NULL,
    cv_file_name VARCHAR(255),
    
    -- Analysis results
    analysis_text TEXT NOT NULL,
    compatibility_score INTEGER NOT NULL CHECK (compatibility_score >= 0 AND compatibility_score <= 100),
    
    -- Detailed breakdown (optional, structured data)
    strengths TEXT,
    weaknesses TEXT,
    recommendations TEXT,
    
    -- Skills match
    matched_skills TEXT,
    missing_skills TEXT,
    
    -- Processing information
    status VARCHAR(50) DEFAULT 'success',
    error_message TEXT,
    model_used VARCHAR(50),
    processing_time_ms INTEGER,
    
    -- Timestamps
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    -- Indexes for better query performance
    CONSTRAINT cv_analyses_user_id_idx CHECK (user_id IS NOT NULL)
);

-- Create indexes
CREATE INDEX idx_cv_analyses_user_id ON erp.cv_analyses(user_id);
CREATE INDEX idx_cv_analyses_created_at ON erp.cv_analyses(created_at DESC);
CREATE INDEX idx_cv_analyses_score ON erp.cv_analyses(compatibility_score DESC);
CREATE INDEX idx_cv_analyses_company ON erp.cv_analyses(company_name);

-- Add comment to table
COMMENT ON TABLE erp.cv_analyses IS 'Stores CV analysis results with job posting compatibility scores and detailed insights';
COMMENT ON COLUMN erp.cv_analyses.compatibility_score IS 'Job compatibility score from 0 to 100';
COMMENT ON COLUMN erp.cv_analyses.analysis_text IS 'Detailed AI-generated analysis of CV against job posting';
COMMENT ON COLUMN erp.cv_analyses.cv_url IS 'Presigned URL or permanent URL to the CV file';
