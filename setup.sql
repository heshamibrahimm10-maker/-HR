-- من جوّه ال HR · CV service. Run once in Supabase > SQL Editor.
-- One table that counts visits and AI uses (no CV text is stored).
create table if not exists public.cv_usage (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  day date not null default current_date,
  task text not null,            -- visit | cv | review | linkedin | revise
  person text not null,          -- a scrambled code for the visitor, not their IP
  ok boolean not null default true,
  ms integer,
  in_tokens integer,
  out_tokens integer,
  cost numeric(10,5)
);
create index if not exists cv_usage_day_person on public.cv_usage (day, person);
create index if not exists cv_usage_day_task on public.cv_usage (day, task);
-- Only the server function (service role) can read or write it.
alter table public.cv_usage enable row level security;
