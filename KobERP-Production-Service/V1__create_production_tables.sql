-- ============================================================
-- KobERP Production Service - Database Migration
-- Schema: production
-- Tables: workstations, boms, bom_items, bom_routings,
--         production_orders, production_order_items, production_costs
-- ============================================================

-- Create schema if it does not exist
CREATE SCHEMA IF NOT EXISTS production;

-- 1) İş İstasyonları
CREATE TABLE IF NOT EXISTS production.workstations (
    id                BIGSERIAL       PRIMARY KEY,
    code              VARCHAR(20)     NOT NULL UNIQUE,
    name              VARCHAR(255)    NOT NULL,
    description       TEXT,
    daily_capacity    INTEGER,
    hourly_rate       NUMERIC(10,2),
    is_active         BOOLEAN         DEFAULT TRUE,
    created_at        TIMESTAMP       DEFAULT NOW(),
    updated_at        TIMESTAMP       DEFAULT NOW()
);

-- 2) Ürün Ağaçları (BOM)
CREATE TABLE IF NOT EXISTS production.boms (
    id                    BIGSERIAL       PRIMARY KEY,
    bom_code              VARCHAR(20)     NOT NULL UNIQUE,
    product_stock_item_id BIGINT          NOT NULL,
    product_name          VARCHAR(255),
    product_stock_code    VARCHAR(20),
    output_quantity       NUMERIC(10,2)   DEFAULT 1,
    description           TEXT,
    is_active             BOOLEAN         DEFAULT TRUE,
    created_at            TIMESTAMP       DEFAULT NOW(),
    updated_at            TIMESTAMP       DEFAULT NOW()
);

-- 3) BOM Malzeme Kalemleri
CREATE TABLE IF NOT EXISTS production.bom_items (
    id                  BIGSERIAL       PRIMARY KEY,
    bom_id              BIGINT          NOT NULL REFERENCES production.boms(id) ON DELETE CASCADE,
    stock_code          VARCHAR(20),
    item_name           VARCHAR(255),
    quantity            NUMERIC(10,4)   NOT NULL,
    unit                VARCHAR(50),
    waste_percentage    NUMERIC(5,2)    DEFAULT 0,
    effective_quantity  NUMERIC(10,4)
);

-- 4) BOM Rotalama
CREATE TABLE IF NOT EXISTS production.bom_routings (
    id                BIGSERIAL       PRIMARY KEY,
    bom_id            BIGINT          NOT NULL REFERENCES production.boms(id) ON DELETE CASCADE,
    workstation_id    BIGINT          NOT NULL REFERENCES production.workstations(id),
    step_order        INTEGER         NOT NULL,
    operation_name    VARCHAR(255),
    duration_minutes  INTEGER,
    description       TEXT
);

-- 5) Üretim Emirleri
CREATE TABLE IF NOT EXISTS production.production_orders (
    id                    BIGSERIAL       PRIMARY KEY,
    order_no              VARCHAR(20)     NOT NULL UNIQUE,
    bom_id                BIGINT          NOT NULL,
    bom_code              VARCHAR(20),
    product_stock_item_id BIGINT          NOT NULL,
    product_name          VARCHAR(255),
    quantity              NUMERIC(10,2)   NOT NULL,
    status                VARCHAR(20)     NOT NULL DEFAULT 'PLANNED',
    planned_start_date    DATE,
    planned_end_date      DATE,
    actual_start_date     DATE,
    actual_end_date       DATE,
    requested_by          VARCHAR(255),
    note                  TEXT,
    created_at            TIMESTAMP       DEFAULT NOW(),
    updated_at            TIMESTAMP       DEFAULT NOW()
);

-- 6) Üretim Emri Malzeme Kalemleri
CREATE TABLE IF NOT EXISTS production.production_order_items (
    id                    BIGSERIAL       PRIMARY KEY,
    production_order_id   BIGINT          NOT NULL REFERENCES production.production_orders(id) ON DELETE CASCADE,
    stock_item_id         BIGINT          NOT NULL,
    stock_code            VARCHAR(20),
    item_name             VARCHAR(255),
    required_quantity     NUMERIC(10,4)   NOT NULL,
    unit                  VARCHAR(50)
);

-- 7) Üretim Maliyetleri
CREATE TABLE IF NOT EXISTS production.production_costs (
    id                    BIGSERIAL       PRIMARY KEY,
    production_order_id   BIGINT          NOT NULL,
    order_no              VARCHAR(20),
    cost_type             VARCHAR(20)     NOT NULL,
    description           VARCHAR(255),
    amount                NUMERIC(15,2)   NOT NULL,
    currency              VARCHAR(10)     DEFAULT 'TRY',
    created_at            TIMESTAMP       DEFAULT NOW()
);

-- ============================================================
-- İndeksler
-- ============================================================
CREATE INDEX IF NOT EXISTS idx_bom_items_bom_id              ON production.bom_items(bom_id);
CREATE INDEX IF NOT EXISTS idx_bom_routings_bom_id           ON production.bom_routings(bom_id);
CREATE INDEX IF NOT EXISTS idx_production_orders_status       ON production.production_orders(status);
CREATE INDEX IF NOT EXISTS idx_production_orders_bom_id       ON production.production_orders(bom_id);
CREATE INDEX IF NOT EXISTS idx_production_order_items_order   ON production.production_order_items(production_order_id);
CREATE INDEX IF NOT EXISTS idx_production_costs_order         ON production.production_costs(production_order_id);
CREATE INDEX IF NOT EXISTS idx_production_costs_type          ON production.production_costs(cost_type);
