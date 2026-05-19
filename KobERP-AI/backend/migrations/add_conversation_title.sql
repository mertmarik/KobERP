-- Migration: Add title column to chatbot_conversations table
-- Date: 2025-12-22

-- Add title column to existing conversations table (nullable)
ALTER TABLE erp.chatbot_conversations 
ADD COLUMN IF NOT EXISTS title VARCHAR(255) NULL;

-- Add comment to the column
COMMENT ON COLUMN erp.chatbot_conversations.title IS 'Auto-generated conversation title based on first user question (can be NULL if generation fails)';

-- Optional: Create index for faster searching by title (only non-null values)
CREATE INDEX IF NOT EXISTS idx_chatbot_conversations_title 
ON erp.chatbot_conversations(title) WHERE title IS NOT NULL;
