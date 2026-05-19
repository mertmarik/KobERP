-- KobERP Expense Service Database Schema
-- Schema: erp

-- Expense Reports (Masraf Formları)
CREATE TABLE IF NOT EXISTS erp.expense_reports (
    id BIGSERIAL PRIMARY KEY,
    report_no VARCHAR(50) NOT NULL UNIQUE,
    employee_id VARCHAR(255) NOT NULL,
    employee_name VARCHAR(200),
    department_id VARCHAR(100),
    title VARCHAR(255) NOT NULL,
    description TEXT,
    total_amount DECIMAL(12, 2) DEFAULT 0,
    total_kdv DECIMAL(12, 2) DEFAULT 0,
    currency VARCHAR(10) DEFAULT 'TL',
    period_start DATE,
    period_end DATE,
    project_id VARCHAR(100),
    project_name VARCHAR(255),
    status VARCHAR(50) NOT NULL DEFAULT 'TASLAK',
    submitted_at TIMESTAMP,
    manager_approved_at TIMESTAMP,
    manager_approved_by VARCHAR(255),
    finance_approved_at TIMESTAMP,
    finance_approved_by VARCHAR(255),
    rejection_reason TEXT,
    anomaly_flags TEXT,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_expense_reports_employee_id ON erp.expense_reports(employee_id);
CREATE INDEX IF NOT EXISTS idx_expense_reports_status ON erp.expense_reports(status);
CREATE INDEX IF NOT EXISTS idx_expense_reports_department_id ON erp.expense_reports(department_id);
CREATE INDEX IF NOT EXISTS idx_expense_reports_project_id ON erp.expense_reports(project_id);
CREATE INDEX IF NOT EXISTS idx_expense_reports_period ON erp.expense_reports(period_start, period_end);

-- Expense Items (Masraf Kalemleri)
CREATE TABLE IF NOT EXISTS erp.expense_items (
    id BIGSERIAL PRIMARY KEY,
    expense_report_id BIGINT NOT NULL REFERENCES erp.expense_reports(id) ON DELETE CASCADE,
    receipt_analysis_id BIGINT,
    date DATE NOT NULL,
    category VARCHAR(50) NOT NULL,
    description TEXT,
    amount DECIMAL(12, 2) NOT NULL,
    kdv_amount DECIMAL(12, 2) DEFAULT 0,
    kdv_rate DECIMAL(5, 2),
    vendor_name VARCHAR(255),
    vendor_tax_no VARCHAR(20),
    receipt_no VARCHAR(100),
    accounting_code VARCHAR(10),
    receipt_image_url VARCHAR(500),
    ai_confidence_score INTEGER,
    manually_edited BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_expense_items_report_id ON erp.expense_items(expense_report_id);
CREATE INDEX IF NOT EXISTS idx_expense_items_category ON erp.expense_items(category);
CREATE INDEX IF NOT EXISTS idx_expense_items_date ON erp.expense_items(date);

-- Budget Limits (Bütçe Sınırları)
CREATE TABLE IF NOT EXISTS erp.budget_limits (
    id BIGSERIAL PRIMARY KEY,
    target_type VARCHAR(50) NOT NULL,
    target_id VARCHAR(255) NOT NULL,
    target_name VARCHAR(255),
    monthly_limit DECIMAL(12, 2) NOT NULL,
    yearly_limit DECIMAL(15, 2),
    current_month_spent DECIMAL(12, 2) DEFAULT 0,
    current_year_spent DECIMAL(15, 2) DEFAULT 0,
    currency VARCHAR(10) DEFAULT 'TL',
    is_active BOOLEAN DEFAULT TRUE,
    created_by VARCHAR(255),
    updated_by VARCHAR(255),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_budget_limits_target ON erp.budget_limits(target_type, target_id);

-- Anomaly Rules (Anomali Kuralları)
CREATE TABLE IF NOT EXISTS erp.anomaly_rules (
    id BIGSERIAL PRIMARY KEY,
    category VARCHAR(50) NOT NULL,
    max_amount DECIMAL(12, 2) NOT NULL,
    average_amount DECIMAL(12, 2),
    description VARCHAR(500),
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Default anomaly rules
INSERT INTO erp.anomaly_rules (category, max_amount, average_amount, description)
VALUES
    ('YEMEK', 2000, 200, 'Yemek harcamaları için maksimum eşik'),
    ('ULASIM', 5000, 300, 'Ulaşım harcamaları için maksimum eşik'),
    ('KONAKLAMA', 10000, 1500, 'Konaklama harcamaları için maksimum eşik'),
    ('YAKIT', 5000, 500, 'Yakıt harcamaları için maksimum eşik'),
    ('OFIS_MALZEMESI', 3000, 300, 'Ofis malzemesi harcamaları için maksimum eşik'),
    ('DIGER', 5000, 500, 'Diğer harcamalar için maksimum eşik')
ON CONFLICT DO NOTHING;
