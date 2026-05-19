-- V2: Add stock_code to stock_items, create stock_movements, stock_counts, stock_count_items tables

-- Add stock_code column to stock_items
ALTER TABLE stock.stock_items ADD COLUMN IF NOT EXISTS stock_code VARCHAR(20);

-- Generate stock_code for existing rows
UPDATE stock.stock_items SET stock_code = 'STK-' || LPAD(CAST(id AS VARCHAR), 4, '0') WHERE stock_code IS NULL;

-- Make stock_code NOT NULL and UNIQUE after populating
ALTER TABLE stock.stock_items ALTER COLUMN stock_code SET NOT NULL;
ALTER TABLE stock.stock_items ADD CONSTRAINT uk_stock_items_stock_code UNIQUE (stock_code);

-- Stock Movements table
CREATE TABLE IF NOT EXISTS stock.stock_movements (
    id BIGSERIAL PRIMARY KEY,
    stock_item_id BIGINT NOT NULL,
    movement_type VARCHAR(20) NOT NULL,
    quantity NUMERIC(12, 2) NOT NULL,
    unit VARCHAR(50) NOT NULL,
    operator VARCHAR(255),
    document_no VARCHAR(100),
    description TEXT,
    movement_date TIMESTAMP NOT NULL DEFAULT NOW(),
    CONSTRAINT fk_stock_movements_stock_item FOREIGN KEY (stock_item_id) REFERENCES stock.stock_items(id)
);

CREATE INDEX IF NOT EXISTS idx_stock_movements_stock_item_id ON stock.stock_movements(stock_item_id);
CREATE INDEX IF NOT EXISTS idx_stock_movements_movement_type ON stock.stock_movements(movement_type);
CREATE INDEX IF NOT EXISTS idx_stock_movements_movement_date ON stock.stock_movements(movement_date);

-- Stock Counts table
CREATE TABLE IF NOT EXISTS stock.stock_counts (
    id BIGSERIAL PRIMARY KEY,
    count_no VARCHAR(20) NOT NULL UNIQUE,
    warehouse VARCHAR(255) NOT NULL,
    start_date DATE NOT NULL,
    end_date DATE,
    operator VARCHAR(255),
    status VARCHAR(20) NOT NULL DEFAULT 'IN_PROGRESS',
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_stock_counts_status ON stock.stock_counts(status);
CREATE INDEX IF NOT EXISTS idx_stock_counts_warehouse ON stock.stock_counts(warehouse);

-- Stock Count Items table
CREATE TABLE IF NOT EXISTS stock.stock_count_items (
    id BIGSERIAL PRIMARY KEY,
    stock_count_id BIGINT NOT NULL,
    stock_item_id BIGINT NOT NULL,
    expected NUMERIC(12, 2) NOT NULL,
    counted NUMERIC(12, 2),
    diff NUMERIC(12, 2),
    CONSTRAINT fk_stock_count_items_count FOREIGN KEY (stock_count_id) REFERENCES stock.stock_counts(id),
    CONSTRAINT fk_stock_count_items_stock_item FOREIGN KEY (stock_item_id) REFERENCES stock.stock_items(id)
);

CREATE INDEX IF NOT EXISTS idx_stock_count_items_count_id ON stock.stock_count_items(stock_count_id);
