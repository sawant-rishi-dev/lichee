-- Lichee Cross-Device Sync State Table (Neon Lakebase Postgres)
CREATE TABLE IF NOT EXISTS public.lichee_user_state (
  user_id TEXT PRIMARY KEY DEFAULT 'default',
  state_json JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
