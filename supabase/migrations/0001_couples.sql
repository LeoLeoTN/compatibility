-- Schema for the `couples` table, dumped from the live Supabase project
-- (zcmietjrgphqyprtdbrh) so it stops living only as hand-made dashboard changes.
-- Read/written by netlify/functions/couple-{create,login,sync}.ts via
-- netlify/functions/lib/couple-db.ts.

create table if not exists public.couples (
  id uuid primary key default gen_random_uuid(),

  -- The 6-char code partners type to join; see generateCode(). Unique rather
  -- than the primary key, which is what makes couple-create's retry-on-23505
  -- (unique_violation) collision loop work.
  code text not null unique,

  -- scrypt(pin, salt) hex digest + its per-row salt; see hashPin/verifyPin.
  pin_hash text not null,
  pin_salt text not null,

  people                      jsonb       not null,
  people_updated_at           timestamptz not null default now(),

  answers                     jsonb       not null default '{"a": {}, "b": {}}'::jsonb,
  answers_updated_at          timestamptz not null default now(),

  reflections                 jsonb       not null default '{}'::jsonb,
  reflections_updated_at      timestamptz not null default now(),

  custom_content              jsonb       not null default '{"categories": [], "extraQuestions": {}}'::jsonb,
  custom_content_updated_at   timestamptz not null default now(),

  disabled_content            jsonb       not null default '{"categoryIds": [], "questionIds": []}'::jsonb,
  disabled_content_updated_at timestamptz not null default now(),

  created_at                  timestamptz not null default now(),

  -- AI results are absent until the couple finishes every question and asks for
  -- an analysis, so these stay nullable with no default.
  ai_dashboard            jsonb,
  ai_dashboard_updated_at timestamptz,
  ai_mbti_types           jsonb not null default '{}'::jsonb,
  ai_mbti_result          jsonb,
  ai_mbti_updated_at      timestamptz
);

-- Every read and write goes through the Netlify functions using the service role
-- key, which bypasses RLS. RLS on with no policies means the anon/publishable key
-- cannot reach this table even though it holds PIN hashes and personal answers.
alter table public.couples enable row level security;
