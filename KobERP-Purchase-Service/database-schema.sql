-- ============================================================
-- KobERP Purchasing Service - Database Schema
-- Schema: erp
-- ============================================================

-- Ensure schema exists
CREATE SCHEMA IF NOT EXISTS erp;

-- ============================================================
-- 1. Suppliers (Tedarikçiler)
-- ============================================================
CREATE TABLE IF NOT EXISTS erp.suppliers (
    id              BIGSERIAL       PRIMARY KEY,
    code            VARCHAR(50)     NOT NULL UNIQUE,
    name            VARCHAR(200)    NOT NULL,
    sector          VARCHAR(100),
    contact         VARCHAR(200),
    phone           VARCHAR(50),
    email           VARCHAR(200),
    city            VARCHAR(100),
    is_active       BOOLEAN         NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMP       NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMP       NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_suppliers_code      ON erp.suppliers(code);
CREATE INDEX IF NOT EXISTS idx_suppliers_name      ON erp.suppliers(name);
CREATE INDEX IF NOT EXISTS idx_suppliers_is_active ON erp.suppliers(is_active);

-- ============================================================
-- 2. Purchase Orders (Satın Alma Siparişleri)
-- ============================================================
CREATE TABLE IF NOT EXISTS erp.purchase_orders (
    id                  BIGSERIAL       PRIMARY KEY,
    po_no               VARCHAR(50)     NOT NULL UNIQUE,
    supplier_id         BIGINT          NOT NULL,
    supplier_name       VARCHAR(200),
    supplier_code       VARCHAR(50),
    order_date          DATE            NOT NULL DEFAULT CURRENT_DATE,
    expected_delivery   DATE,
    total_amount        DECIMAL(15, 2)  NOT NULL DEFAULT 0,
    currency            VARCHAR(10)     NOT NULL DEFAULT 'TRY',
    status              VARCHAR(50)     NOT NULL DEFAULT 'Beklemede',
    note                TEXT,
    created_at          TIMESTAMP       NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMP       NOT NULL DEFAULT NOW(),
    CONSTRAINT fk_po_supplier FOREIGN KEY (supplier_id) REFERENCES erp.suppliers(id)
);

CREATE INDEX IF NOT EXISTS idx_po_po_no        ON erp.purchase_orders(po_no);
CREATE INDEX IF NOT EXISTS idx_po_supplier_id  ON erp.purchase_orders(supplier_id);
CREATE INDEX IF NOT EXISTS idx_po_status       ON erp.purchase_orders(status);
CREATE INDEX IF NOT EXISTS idx_po_order_date   ON erp.purchase_orders(order_date);

-- ============================================================
-- 3. Purchase Order Items (Sipariş Kalemleri)
-- ============================================================
CREATE TABLE IF NOT EXISTS erp.purchase_order_items (
    id                  BIGSERIAL       PRIMARY KEY,
    purchase_order_id   BIGINT          NOT NULL,
    stock_code          VARCHAR(50)     NOT NULL,
    name                VARCHAR(200)    NOT NULL,
    quantity            INTEGER         NOT NULL,
    unit                VARCHAR(50)     NOT NULL,
    unit_price          DECIMAL(12, 2)  NOT NULL DEFAULT 0,
    total               DECIMAL(15, 2)  NOT NULL DEFAULT 0,
    CONSTRAINT fk_poi_purchase_order FOREIGN KEY (purchase_order_id) REFERENCES erp.purchase_orders(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_poi_purchase_order_id ON erp.purchase_order_items(purchase_order_id);

-- ============================================================
-- 4. Purchase Requests (Satın Alma Talepleri)
-- ============================================================
CREATE TABLE IF NOT EXISTS erp.purchase_requests (
    id              BIGSERIAL       PRIMARY KEY,
    req_no          VARCHAR(50)     NOT NULL UNIQUE,
    requested_by    VARCHAR(200)    NOT NULL,
    department      VARCHAR(100),
    request_date    DATE            NOT NULL DEFAULT CURRENT_DATE,
    status          VARCHAR(50)     NOT NULL DEFAULT 'Taslak',
    note            TEXT,
    created_at      TIMESTAMP       NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMP       NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_pr_req_no      ON erp.purchase_requests(req_no);
CREATE INDEX IF NOT EXISTS idx_pr_status      ON erp.purchase_requests(status);
CREATE INDEX IF NOT EXISTS idx_pr_department  ON erp.purchase_requests(department);

-- ============================================================
-- 5. Purchase Request Items (Talep Kalemleri)
-- ============================================================
CREATE TABLE IF NOT EXISTS erp.purchase_request_items (
    id                      BIGSERIAL       PRIMARY KEY,
    purchase_request_id     BIGINT          NOT NULL,
    stock_code              VARCHAR(50)     NOT NULL,
    name                    VARCHAR(200)    NOT NULL,
    quantity                INTEGER         NOT NULL,
    unit                    VARCHAR(50)     NOT NULL,
    CONSTRAINT fk_pri_purchase_request FOREIGN KEY (purchase_request_id) REFERENCES erp.purchase_requests(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_pri_purchase_request_id ON erp.purchase_request_items(purchase_request_id);

-- ============================================================
-- 6. Purchase Invoices (Satın Alma Faturaları)
-- ============================================================
CREATE TABLE IF NOT EXISTS erp.purchase_invoices (
    id              BIGSERIAL       PRIMARY KEY,
    invoice_no      VARCHAR(50)     NOT NULL UNIQUE,
    po_no           VARCHAR(50),
    supplier_id     BIGINT,
    supplier_name   VARCHAR(200),
    invoice_date    DATE            NOT NULL DEFAULT CURRENT_DATE,
    invoice_amount  DECIMAL(15, 2)  NOT NULL DEFAULT 0,
    po_amount       DECIMAL(15, 2)  DEFAULT 0,
    diff            DECIMAL(15, 2)  DEFAULT 0,
    status          VARCHAR(50)     NOT NULL DEFAULT 'Bekliyor',
    created_at      TIMESTAMP       NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMP       NOT NULL DEFAULT NOW(),
    CONSTRAINT fk_pi_supplier FOREIGN KEY (supplier_id) REFERENCES erp.suppliers(id)
);

CREATE INDEX IF NOT EXISTS idx_pi_invoice_no   ON erp.purchase_invoices(invoice_no);
CREATE INDEX IF NOT EXISTS idx_pi_po_no        ON erp.purchase_invoices(po_no);
CREATE INDEX IF NOT EXISTS idx_pi_supplier_id  ON erp.purchase_invoices(supplier_id);
CREATE INDEX IF NOT EXISTS idx_pi_invoice_date ON erp.purchase_invoices(invoice_date);
CREATE INDEX IF NOT EXISTS idx_pi_status       ON erp.purchase_invoices(status);
