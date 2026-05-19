-- Receipt Analyses Table for AI-Driven Expense Management
CREATE TABLE IF NOT EXISTS erp.receipt_analyses (
    id BIGSERIAL PRIMARY KEY,
    user_id VARCHAR(255) NOT NULL,
    user_email VARCHAR(255),
    tarih DATE,
    tutar DECIMAL(12, 2),
    kdv_orani INTEGER,
    kdv_tutari DECIMAL(12, 2),
    vergi_no VARCHAR(20),
    satici_bilgisi VARCHAR(500),
    fis_no VARCHAR(100),
    kategori VARCHAR(50),
    muhasebe_kodu VARCHAR(10),
    para_birimi VARCHAR(10) DEFAULT 'TL',
    confidence_score INTEGER,
    file_name VARCHAR(255),
    file_url VARCHAR(500),
    raw_response TEXT,
    status VARCHAR(50) DEFAULT 'success',
    error_message TEXT,
    model_used VARCHAR(50),
    processing_time_ms INTEGER,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_receipt_analyses_user_id ON erp.receipt_analyses(user_id);
CREATE INDEX IF NOT EXISTS idx_receipt_analyses_kategori ON erp.receipt_analyses(kategori);
CREATE INDEX IF NOT EXISTS idx_receipt_analyses_tarih ON erp.receipt_analyses(tarih);
CREATE INDEX IF NOT EXISTS idx_receipt_analyses_status ON erp.receipt_analyses(status);
