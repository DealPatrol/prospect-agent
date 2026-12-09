-- Gig Bids voice profiles and draft history.
-- Also applied on first database request from src/lib/db/sql.ts.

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
