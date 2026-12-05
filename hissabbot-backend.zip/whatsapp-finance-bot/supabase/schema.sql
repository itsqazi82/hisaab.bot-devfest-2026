-- ================================================
-- AI FINANCE WHATSAPP BOT - SUPABASE SCHEMA
-- Run this in the Supabase SQL editor
-- ================================================

create extension if not exists "uuid-ossp";

-- ------------------------------------------------
-- users
-- ------------------------------------------------
create table if not exists users (
    whatsapp_id           text primary key,
    gmail_connected        boolean default false,
    gmail_email             text,
    gmail_refresh_token     text,
    bank_senders            jsonb default '[]'::jsonb,
    banks                   jsonb default '[]'::jsonb,
    onboarding_complete     boolean default false,
    onboarding_step         text default 'new',
    pending_bank_name       text,
    categories jsonb default '["Food","Transport","Petrol","Shopping","Bills","Entertainment","Health","Education","Mobile","Bank Fees","Income","Other"]'::jsonb,
    created_at              timestamptz default now(),
    updated_at              timestamptz default now()
);

-- ------------------------------------------------
-- expenses
-- ------------------------------------------------
create table if not exists expenses (
    id                uuid primary key default uuid_generate_v4(),
    user_id           text not null references users(whatsapp_id) on delete cascade,
    amount            numeric not null,
    currency          text default 'PKR',
    merchant          text,
    category          text default 'Other',
    transaction_type  text default 'expense', -- 'expense' | 'income'
    description       text,
    source             text default 'manual', -- 'manual' | 'bank_email'
    transaction_date  timestamptz default now(),
    created_at         timestamptz default now(),
    bank_email_id      text
);

create index if not exists idx_expenses_user on expenses(user_id);
create index if not exists idx_expenses_user_date on expenses(user_id, transaction_date);
create index if not exists idx_expenses_user_category on expenses(user_id, category);

-- ------------------------------------------------
-- processed_emails (duplicate protection)
-- ------------------------------------------------
create table if not exists processed_emails (
    message_id   text primary key,
    user_id      text not null references users(whatsapp_id) on delete cascade,
    processed_at timestamptz default now()
);

-- ------------------------------------------------
-- oauth_states (Gmail OAuth CSRF protection)
-- ------------------------------------------------
create table if not exists oauth_states (
    state      text primary key,
    user_id    text not null,
    created_at timestamptz default now()
);

-- Row Level Security: this backend uses the Supabase SERVICE ROLE key only
-- (never the anon/public key), so RLS below blocks all direct client access
-- while the service role bypasses RLS entirely.
alter table users enable row level security;
alter table expenses enable row level security;
alter table processed_emails enable row level security;
alter table oauth_states enable row level security;

-- No policies are created on purpose: with RLS enabled and zero policies,
-- the anon/public API key can read or write nothing. Only the service role
-- key (used exclusively by this Express server) can access these tables.
