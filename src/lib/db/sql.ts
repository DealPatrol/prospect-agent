export const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS users (
  id text PRIMARY KEY,
  email text NOT NULL UNIQUE,
  name text NOT NULL,
  password_hash text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS sessions (
  id text PRIMARY KEY,
  user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash text NOT NULL UNIQUE,
  expires_at timestamptz NOT NULL
);

CREATE TABLE IF NOT EXISTS workspaces (
  user_id text PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  offer text NOT NULL DEFAULT '',
  industry text NOT NULL DEFAULT '',
  title text NOT NULL DEFAULT '',
  location text NOT NULL DEFAULT '',
  company_size text NOT NULL DEFAULT '',
  booking_url text NOT NULL DEFAULT '',
  sender_name text NOT NULL DEFAULT '',
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS prospects (
  id text PRIMARY KEY,
  user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name text NOT NULL DEFAULT '',
  title text NOT NULL DEFAULT '',
  company text NOT NULL DEFAULT '',
  website text NOT NULL DEFAULT '',
  linkedin_url text NOT NULL DEFAULT '',
  location text NOT NULL DEFAULT '',
  email text NOT NULL DEFAULT '',
  source text NOT NULL DEFAULT 'manual',
  stage text NOT NULL DEFAULT 'new',
  enrichment jsonb,
  messages jsonb,
  last_reply text NOT NULL DEFAULT '',
  suggested_reply text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS prospects_user_id_idx ON prospects (user_id);
CREATE INDEX IF NOT EXISTS sessions_user_id_idx ON sessions (user_id);

CREATE TABLE IF NOT EXISTS waitlist (
  id text PRIMARY KEY,
  email text NOT NULL,
  plan text NOT NULL DEFAULT 'starter',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS gig_profiles (
  user_id text PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  skills text NOT NULL DEFAULT '',
  rate text NOT NULL DEFAULT '',
  portfolio_links text NOT NULL DEFAULT '',
  proposals jsonb NOT NULL DEFAULT '[]'::jsonb,
  tone text NOT NULL DEFAULT '',
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS gig_drafts (
  id text PRIMARY KEY,
  user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  platform text NOT NULL DEFAULT 'other',
  job_title text NOT NULL DEFAULT '',
  job_url text NOT NULL DEFAULT '',
  job_excerpt text NOT NULL DEFAULT '',
  fit_score integer NOT NULL DEFAULT 0,
  fit_reasons jsonb NOT NULL DEFAULT '[]'::jsonb,
  proposal text NOT NULL DEFAULT '',
  screening_answers jsonb NOT NULL DEFAULT '[]'::jsonb,
  suggested_bid text NOT NULL DEFAULT '',
  bid_note text NOT NULL DEFAULT '',
  method text NOT NULL DEFAULT 'template',
  notice text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS gig_drafts_user_id_idx ON gig_drafts (user_id);
`;
