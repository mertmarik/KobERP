-- Add product_type column for Hammadde/Yarı Mamul/Mamul/Diğer classification
ALTER TABLE stock.stock_items ADD COLUMN IF NOT EXISTS product_type VARCHAR(20) DEFAULT 'DIGER';
CREATE INDEX IF NOT EXISTS idx_stock_items_product_type ON stock.stock_items(product_type);
