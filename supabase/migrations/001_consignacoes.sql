-- =====================================================
--  Consignações — execute após o schema.sql principal
-- =====================================================

-- Enum de status
do $$ begin
  create type status_consignacao as enum ('aberta', 'fechada', 'cancelada');
exception when duplicate_object then null; end $$;

-- Tabela principal
create table if not exists public.consignacoes (
  id          uuid        primary key default gen_random_uuid(),
  cliente_id  uuid        not null references public.clientes(id) on delete restrict,
  status      text        not null default 'aberta'
              check (status in ('aberta', 'fechada', 'cancelada')),
  observacoes text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- Itens da consignação
create table if not exists public.consignacao_itens (
  id               uuid          primary key default gen_random_uuid(),
  consignacao_id   uuid          not null references public.consignacoes(id) on delete cascade,
  produto_id       uuid          not null references public.produtos(id) on delete restrict,
  nome_produto     text          not null,
  qtd_saida        integer       not null check (qtd_saida > 0),
  preco_unit       numeric(10,2) not null check (preco_unit >= 0),
  created_at       timestamptz   not null default now()
);

-- Índices
create index if not exists idx_consignacoes_cliente    on public.consignacoes(cliente_id);
create index if not exists idx_consignacoes_status     on public.consignacoes(status);
create index if not exists idx_consignacoes_created    on public.consignacoes(created_at desc);
create index if not exists idx_cons_itens_consignacao  on public.consignacao_itens(consignacao_id);
create index if not exists idx_cons_itens_produto      on public.consignacao_itens(produto_id);

-- Trigger updated_at
create or replace trigger trg_consignacoes_updated_at
  before update on public.consignacoes
  for each row execute function set_updated_at();

-- RLS
alter table public.consignacoes       enable row level security;
alter table public.consignacao_itens  enable row level security;

create policy "consignacoes: acesso total"
  on public.consignacoes for all using (true) with check (true);

create policy "cons_itens: acesso total"
  on public.consignacao_itens for all using (true) with check (true);
