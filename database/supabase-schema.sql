create table if not exists public.ledgerly_users (
  id text primary key,
  username text not null unique,
  email text not null unique,
  data jsonb not null
);

create table if not exists public.ledgerly_user_documents (
  user_id text not null references public.ledgerly_users(id) on delete cascade,
  document_id text not null,
  data jsonb not null,
  primary key (user_id, document_id)
);

create table if not exists public.ledgerly_sessions (
  token_hash text primary key,
  user_id text not null references public.ledgerly_users(id) on delete cascade,
  expires_at bigint not null
);

create index if not exists ledgerly_sessions_user_id_idx
  on public.ledgerly_sessions (user_id);

alter table public.ledgerly_users enable row level security;
alter table public.ledgerly_user_documents enable row level security;
alter table public.ledgerly_sessions enable row level security;

revoke all on public.ledgerly_users, public.ledgerly_user_documents, public.ledgerly_sessions
  from anon, authenticated;
grant all on public.ledgerly_users, public.ledgerly_user_documents, public.ledgerly_sessions
  to service_role;
