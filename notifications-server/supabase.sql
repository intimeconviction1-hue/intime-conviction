-- Run in a private Supabase project. No public client policies.
create table if not exists public.push_subscriptions (
 id text primary key, secret_hash text not null, subscription jsonb not null,
 categories text[] not null, updated_at timestamptz not null default now()
);
alter table public.push_subscriptions enable row level security;
revoke all on public.push_subscriptions from anon, authenticated;
create table if not exists public.push_deliveries (
 publication_id text primary key, created_at timestamptz not null default now()
);
alter table public.push_deliveries enable row level security;
revoke all on public.push_deliveries from anon, authenticated;
