-- Migration: Add human_taking support
-- Description: Adds columns for human taking control (idempotent)
-- Note: SQLite requires checking columns programmatically

-- This migration is handled by migrate.ts which catches "duplicate column name" errors
-- The actual ALTER TABLE statements are in the code below as fallback

-- For new databases, the schema.sql already includes these columns
-- This migration is for existing databases that need the upgrade
