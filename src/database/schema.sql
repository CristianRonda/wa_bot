-- Blacklist table
CREATE TABLE IF NOT EXISTS blacklist (
  phone TEXT PRIMARY KEY,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- User contexts table
CREATE TABLE IF NOT EXISTS user_contexts (
  chat_id TEXT PRIMARY KEY,
  summary TEXT,
  human_taking INTEGER DEFAULT 0,
  human_taking_at DATETIME,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Chat messages table
CREATE TABLE IF NOT EXISTS chat_messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  chat_id TEXT,
  role TEXT CHECK(role IN ('user', 'assistant')),
  content TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (chat_id) REFERENCES user_contexts(chat_id)
);

-- Auth sessions table for Baileys
CREATE TABLE IF NOT EXISTS auth_sessions (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  session_data BLOB NOT NULL,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
