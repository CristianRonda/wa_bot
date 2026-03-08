-- Migration 004: Add name and reason columns to blacklist
-- Allows tracking who was blacklisted and why

ALTER TABLE blacklist ADD COLUMN name TEXT;
ALTER TABLE blacklist ADD COLUMN reason TEXT;

-- Create index for name searches
CREATE INDEX IF NOT EXISTS idx_blacklist_name ON blacklist(name);
