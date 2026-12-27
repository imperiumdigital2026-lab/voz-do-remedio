-- Voz do Remédio: esquema do banco (PostgreSQL / Supabase)
create extension if not exists pgcrypto;

create table if not exists public.config_familia (
  id smallint primary key default 1 check (id = 1),
  nome_idoso text not null,
  whatsapp_familiar text not null,
  pin_hash text not null,
  criado_em timestamptz not null default now()
);

create table if not exists public.remedios_idoso (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  para_que_serve text,
  dose text not null,
  vezes_dia int not null default 1 check (vezes_dia between 1 and 12),
  horarios text[] not null default '{}',
  foto_url text not null,
  estoque int not null default 0 check (estoque >= 0),
  intervalo_minimo_horas int not null default 8 check (intervalo_minimo_horas > 0),
  ativo boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.contatos_familia (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  parentesco text,
  whatsapp text not null,
  foto_url text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.registros_uso (
  id uuid primary key default gen_random_uuid(),
  remedio_id uuid not null references public.remedios_idoso(id) on delete cascade,
  tomado_em timestamptz not null default now()
);
create index if not exists registros_uso_remedio_idx on public.registros_uso (remedio_id, tomado_em desc);

create table if not exists public.alertas_familia (
  id uuid primary key default gen_random_uuid(),
  tipo text not null,
  mensagem text not null,
  criado_em timestamptz not null default now()
);

-- Acesso: o app usa somente a chave service role no servidor (rotas /api).
-- Sem políticas para anon/authenticated: o navegador não lê nem escreve direto.
alter table public.config_familia enable row level security;
alter table public.remedios_idoso enable row level security;
alter table public.contatos_familia enable row level security;
alter table public.registros_uso enable row level security;
alter table public.alertas_familia enable row level security;

insert into storage.buckets (id, name, public)
values ('fotos', 'fotos', true)
on conflict (id) do nothing;
