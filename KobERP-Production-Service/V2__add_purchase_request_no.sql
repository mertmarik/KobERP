-- Add purchase_request_no column to track auto-created purchase requests from MRP analysis
ALTER TABLE production.production_orders ADD COLUMN IF NOT EXISTS purchase_request_no VARCHAR(50);
