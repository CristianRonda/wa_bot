-- Migration 005: Add indexes for better stats query performance
-- Improves performance of date-range queries and aggregations

-- Indexes for chat_messages table (if not already exists)
CREATE INDEX IF NOT EXISTS idx_chat_messages_created_at ON chat_messages(created_at);
CREATE INDEX IF NOT EXISTS idx_chat_messages_chat_date ON chat_messages(chat_id, created_at);
CREATE INDEX IF NOT EXISTS idx_chat_messages_role ON chat_messages(role);

-- Indexes for user_contexts table
CREATE INDEX IF NOT EXISTS idx_user_contexts_human_taking ON user_contexts(human_taking);
CREATE INDEX IF NOT EXISTS idx_user_contexts_updated_at ON user_contexts(updated_at);
