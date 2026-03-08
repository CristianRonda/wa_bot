-- Migration 003: Whitelist System for QA Testing
-- Allows restricting bot responses to specific users during testing phase

CREATE TABLE IF NOT EXISTS whitelist (
  phone TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Index for efficient name searches
CREATE INDEX IF NOT EXISTS idx_whitelist_name ON whitelist(name);
