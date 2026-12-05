-- =============================================================
--  CanDelivery ERP — Schema Supabase
--  Execute este script no SQL Editor do Supabase
--  Ordem: extensões → enums → tabelas → índices → triggers
--         → RLS policies → dados mock
-- =============================================================

-- ─────────────────────────────────────────
-- 0. RESET — garante execução idempotente
--    (remove objetos de execuções anteriores)
-- ─────────────────────────────────────────
drop table if exists public.consignacao_itens  cascade;
drop table if exists public.itens_consignados  cascade;
drop table if exists public.consignacoes       cascade;
drop table if exists public.pagamentos         cascade;
drop table if exists public.entregas           cascade;
drop table if exists public.pedido_itens       cascade;
drop table if exists public.pedidos            cascade;
drop table if exists public.enderecos_clientes cascade;
drop table if exists public.entregadores       cascade;
drop table if exists public.produtos           cascade;
drop table if exists public.categorias         cascade;
drop table if exists public.clientes           cascade;
drop table if exists public.perfis             cascade;

drop function if exists public.set_updated_at() cascade;
drop function if exists public.get_my_role()    cascade;

drop type if exists public.status_pedido    cascade;
drop type if exists public.status_entrega   cascade;
drop type if exists public.forma_pagamento  cascade;
drop type if exists public.status_pagamento cascade;


-- ─────────────────────────────────────────
-- 1. EXTENSÕES
-- ─────────────────────────────────────────
create extension if not exists "uuid-ossp";
create extension if not exists "pgcrypto";


-- ─────────────────────────────────────────
-- 2. ENUMS
-- ─────────────────────────────────────────
do $$ begin
  create type status_pedido as enum (
    'pendente',
    'confirmado',
    'em_preparo',
    'saiu_entrega',
    'entregue',
    'cancelado'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type status_entrega as enum (
    'aguardando',
    'em_rota',
    'entregue',
    'devolvido'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type forma_pagamento as enum (
    'dinheiro',
    'cartao_debito',
    'cartao_credito',
    'pix',
    'vale_refeicao'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type status_pagamento as enum (
    'pendente',
    'aprovado',
    'recusado',
    'estornado'
  );
exception when duplicate_object then null; end $$;


-- ─────────────────────────────────────────
-- 3. FUNÇÃO UTILITÁRIA — atualiza updated_at
-- ─────────────────────────────────────────
create or replace function set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;


-- ─────────────────────────────────────────
-- 4. TABELAS
-- ─────────────────────────────────────────

-- 4.1 PERFIS (espelha auth.users do Supabase)
create table if not exists public.perfis (
  id          uuid primary key references auth.users(id) on delete cascade,
  nome        text        not null,
  email       text        not null unique,
  telefone    text,
  avatar_url  text,
  role        text        not null default 'operador'
                check (role in ('admin', 'operador', 'entregador')),
  ativo       boolean     not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- 4.2 CATEGORIAS DE PRODUTOS
create table if not exists public.categorias (
  id          uuid        primary key default gen_random_uuid(),
  nome        text        not null unique,
  descricao   text,
  ativo       boolean     not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- 4.3 PRODUTOS
create table if not exists public.produtos (
  id            uuid        primary key default gen_random_uuid(),
  categoria_id  uuid        references public.categorias(id) on delete set null,
  nome          text        not null,
  descricao     text,
  preco         numeric(10,2) not null check (preco >= 0),
  estoque       integer     not null default 0 check (estoque >= 0),
  imagem_url    text,
  ativo         boolean     not null default true,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

-- 4.4 CLIENTES
create table if not exists public.clientes (
  id          uuid        primary key default gen_random_uuid(),
  nome        text        not null,
  telefone    text,
  email       text,
  documento   text,                  -- CPF / CNPJ
  observacoes text,
  ativo       boolean     not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- 4.5 ENDEREÇOS DOS CLIENTES
create table if not exists public.enderecos_clientes (
  id           uuid        primary key default gen_random_uuid(),
  cliente_id   uuid        not null references public.clientes(id) on delete cascade,
  apelido      text,                  -- ex: "Casa", "Trabalho"
  cep          text,
  logradouro   text        not null,
  numero       text,
  complemento  text,
  bairro       text,
  cidade       text        not null,
  estado       char(2)     not null,
  principal    boolean     not null default false,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

-- 4.6 ENTREGADORES
create table if not exists public.entregadores (
  id            uuid        primary key default gen_random_uuid(),
  perfil_id     uuid        references public.perfis(id) on delete set null,
  nome          text        not null,
  telefone      text,
  veiculo       text,
  placa         text,
  ativo         boolean     not null default true,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

-- 4.7 PEDIDOS
create table if not exists public.pedidos (
  id                uuid          primary key default gen_random_uuid(),
  cliente_id        uuid          not null references public.clientes(id) on delete restrict,
  endereco_id       uuid          references public.enderecos_clientes(id) on delete set null,
  status            status_pedido not null default 'pendente',
  subtotal          numeric(10,2) not null default 0 check (subtotal >= 0),
  taxa_entrega      numeric(10,2) not null default 0 check (taxa_entrega >= 0),
  desconto          numeric(10,2) not null default 0 check (desconto >= 0),
  total             numeric(10,2) generated always as (subtotal + taxa_entrega - desconto) stored,
  observacoes       text,
  origem            text          default 'balcao'
                    check (origem in ('balcao', 'whatsapp', 'app', 'site')),
  created_at        timestamptz   not null default now(),
  updated_at        timestamptz   not null default now()
);

-- 4.8 ITENS DO PEDIDO
create table if not exists public.pedido_itens (
  id           uuid          primary key default gen_random_uuid(),
  pedido_id    uuid          not null references public.pedidos(id) on delete cascade,
  produto_id   uuid          not null references public.produtos(id) on delete restrict,
  quantidade   integer       not null check (quantidade > 0),
  preco_unit   numeric(10,2) not null check (preco_unit >= 0),
  subtotal     numeric(10,2) generated always as (quantidade * preco_unit) stored,
  observacoes  text,
  created_at   timestamptz   not null default now()
);

-- 4.9 ENTREGAS
create table if not exists public.entregas (
  id              uuid           primary key default gen_random_uuid(),
  pedido_id       uuid           not null unique references public.pedidos(id) on delete cascade,
  entregador_id   uuid           references public.entregadores(id) on delete set null,
  status          status_entrega not null default 'aguardando',
  saiu_em         timestamptz,
  entregue_em     timestamptz,
  observacoes     text,
  created_at      timestamptz    not null default now(),
  updated_at      timestamptz    not null default now()
);

-- 4.10 PAGAMENTOS
create table if not exists public.pagamentos (
  id              uuid             primary key default gen_random_uuid(),
  pedido_id       uuid             not null references public.pedidos(id) on delete restrict,
  forma           forma_pagamento  not null,
  status          status_pagamento not null default 'pendente',
  valor           numeric(10,2)    not null check (valor > 0),
  troco_para      numeric(10,2),   -- valor informado para troco (dinheiro)
  referencia_ext  text,            -- ID externo (gateway de pagamento, PIX txid etc.)
  pago_em         timestamptz,
  created_at      timestamptz      not null default now(),
  updated_at      timestamptz      not null default now()
);


-- ─────────────────────────────────────────
-- 5. ÍNDICES
-- ─────────────────────────────────────────

-- clientes
create index if not exists idx_clientes_nome        on public.clientes(nome);
create index if not exists idx_clientes_telefone    on public.clientes(telefone);
create index if not exists idx_clientes_email       on public.clientes(email);

-- enderecos_clientes
create index if not exists idx_enderecos_cliente_id on public.enderecos_clientes(cliente_id);

-- produtos
create index if not exists idx_produtos_categoria   on public.produtos(categoria_id);
create index if not exists idx_produtos_nome        on public.produtos(nome);
create index if not exists idx_produtos_ativo       on public.produtos(ativo);

-- pedidos
create index if not exists idx_pedidos_cliente_id   on public.pedidos(cliente_id);
create index if not exists idx_pedidos_status       on public.pedidos(status);
create index if not exists idx_pedidos_created_at   on public.pedidos(created_at desc);

-- pedido_itens
create index if not exists idx_itens_pedido_id      on public.pedido_itens(pedido_id);
create index if not exists idx_itens_produto_id     on public.pedido_itens(produto_id);

-- entregas
create index if not exists idx_entregas_pedido_id       on public.entregas(pedido_id);
create index if not exists idx_entregas_entregador_id   on public.entregas(entregador_id);
create index if not exists idx_entregas_status          on public.entregas(status);

-- pagamentos
create index if not exists idx_pagamentos_pedido_id     on public.pagamentos(pedido_id);
create index if not exists idx_pagamentos_status        on public.pagamentos(status);


-- ─────────────────────────────────────────
-- 6. TRIGGERS — updated_at automático
-- ─────────────────────────────────────────

create or replace trigger trg_perfis_updated_at
  before update on public.perfis
  for each row execute function set_updated_at();

create or replace trigger trg_categorias_updated_at
  before update on public.categorias
  for each row execute function set_updated_at();

create or replace trigger trg_produtos_updated_at
  before update on public.produtos
  for each row execute function set_updated_at();

create or replace trigger trg_clientes_updated_at
  before update on public.clientes
  for each row execute function set_updated_at();

create or replace trigger trg_enderecos_updated_at
  before update on public.enderecos_clientes
  for each row execute function set_updated_at();

create or replace trigger trg_entregadores_updated_at
  before update on public.entregadores
  for each row execute function set_updated_at();

create or replace trigger trg_pedidos_updated_at
  before update on public.pedidos
  for each row execute function set_updated_at();

create or replace trigger trg_entregas_updated_at
  before update on public.entregas
  for each row execute function set_updated_at();

create or replace trigger trg_pagamentos_updated_at
  before update on public.pagamentos
  for each row execute function set_updated_at();


-- ─────────────────────────────────────────
-- 7. ROW LEVEL SECURITY (RLS)
-- ─────────────────────────────────────────

-- Habilita RLS em todas as tabelas
alter table public.perfis               enable row level security;
alter table public.categorias           enable row level security;
alter table public.produtos             enable row level security;
alter table public.clientes             enable row level security;
alter table public.enderecos_clientes   enable row level security;
alter table public.entregadores         enable row level security;
alter table public.pedidos              enable row level security;
alter table public.pedido_itens         enable row level security;
alter table public.entregas             enable row level security;
alter table public.pagamentos           enable row level security;

-- ── NOTA: Políticas abertas para uso sem autenticação (app interno).
--    Para produção com multi-usuário, substituir por políticas baseadas em auth.uid().

create policy "categorias: acesso total"      on public.categorias      for all using (true) with check (true);
create policy "produtos: acesso total"        on public.produtos        for all using (true) with check (true);
create policy "clientes: acesso total"        on public.clientes        for all using (true) with check (true);
create policy "enderecos: acesso total"       on public.enderecos_clientes for all using (true) with check (true);
create policy "entregadores: acesso total"    on public.entregadores    for all using (true) with check (true);
create policy "pedidos: acesso total"         on public.pedidos         for all using (true) with check (true);
create policy "pedido_itens: acesso total"    on public.pedido_itens    for all using (true) with check (true);
create policy "entregas: acesso total"        on public.entregas        for all using (true) with check (true);
create policy "pagamentos: acesso total"      on public.pagamentos      for all using (true) with check (true);
  );


-- ─────────────────────────────────────────
-- 8. DADOS MOCK DE EXEMPLO
-- ─────────────────────────────────────────

-- 8.1 Categorias
insert into public.categorias (id, nome, descricao) values
  ('11111111-0000-0000-0000-000000000001', 'Lanches',        'Hambúrgueres, hot dogs e sanduíches'),
  ('11111111-0000-0000-0000-000000000002', 'Pizzas',         'Pizzas tradicionais e especiais'),
  ('11111111-0000-0000-0000-000000000003', 'Bebidas',        'Refrigerantes, sucos e águas'),
  ('11111111-0000-0000-0000-000000000004', 'Sobremesas',     'Sorvetes, bolos e doces'),
  ('11111111-0000-0000-0000-000000000005', 'Acompanhamentos','Batata frita, onion rings e mais')
on conflict (id) do nothing;

-- 8.2 Produtos
insert into public.produtos (id, categoria_id, nome, descricao, preco, estoque) values
  ('22222222-0000-0000-0000-000000000001', '11111111-0000-0000-0000-000000000001',
   'X-Burguer Clássico',    'Pão brioche, 180g de carne, queijo, alface e tomate', 28.90, 100),
  ('22222222-0000-0000-0000-000000000002', '11111111-0000-0000-0000-000000000001',
   'X-Bacon Duplo',         'Pão brioche, 2x carne 150g, bacon crocante, cheddar',  39.90, 80),
  ('22222222-0000-0000-0000-000000000003', '11111111-0000-0000-0000-000000000002',
   'Pizza Margherita M',    'Molho de tomate, mussarela e manjericão — 8 fatias',  45.00, 50),
  ('22222222-0000-0000-0000-000000000004', '11111111-0000-0000-0000-000000000002',
   'Pizza Calabresa G',     'Molho de tomate, mussarela e calabresa — 12 fatias',  62.00, 50),
  ('22222222-0000-0000-0000-000000000005', '11111111-0000-0000-0000-000000000003',
   'Coca-Cola 350ml',       'Lata gelada',                                           6.00, 200),
  ('22222222-0000-0000-0000-000000000006', '11111111-0000-0000-0000-000000000003',
   'Suco de Laranja 500ml', 'Suco natural espremido na hora',                       12.00, 60),
  ('22222222-0000-0000-0000-000000000007', '11111111-0000-0000-0000-000000000004',
   'Sorvete 2 Bolas',       'Escolha 2 sabores da nossa lista',                     14.00, 40),
  ('22222222-0000-0000-0000-000000000008', '11111111-0000-0000-0000-000000000005',
   'Batata Frita Grande',   'Batata palito crocante 300g',                          18.00, 120)
on conflict (id) do nothing;

-- 8.3 Clientes
insert into public.clientes (id, nome, telefone, email, documento) values
  ('33333333-0000-0000-0000-000000000001', 'Ana Paula Santos',   '(11) 91234-5678', 'ana.santos@email.com',  '111.222.333-44'),
  ('33333333-0000-0000-0000-000000000002', 'Carlos Oliveira',    '(11) 98765-4321', 'carlos.oli@email.com',  '222.333.444-55'),
  ('33333333-0000-0000-0000-000000000003', 'Mariana Costa',      '(21) 99887-6655', 'mari.costa@email.com',  '333.444.555-66'),
  ('33333333-0000-0000-0000-000000000004', 'João Pedro Lima',    '(31) 97654-3210', 'joao.lima@email.com',   '444.555.666-77'),
  ('33333333-0000-0000-0000-000000000005', 'Fernanda Rodrigues', '(41) 96543-2109', 'fer.rodri@email.com',   '555.666.777-88')
on conflict (id) do nothing;

-- 8.4 Endereços dos clientes
insert into public.enderecos_clientes
  (id, cliente_id, apelido, cep, logradouro, numero, bairro, cidade, estado, principal)
values
  ('44444444-0000-0000-0000-000000000001', '33333333-0000-0000-0000-000000000001',
   'Casa', '01310-100', 'Av. Paulista', '1000', 'Bela Vista', 'São Paulo', 'SP', true),
  ('44444444-0000-0000-0000-000000000002', '33333333-0000-0000-0000-000000000001',
   'Trabalho', '01310-200', 'Rua Augusta', '500', 'Consolação', 'São Paulo', 'SP', false),
  ('44444444-0000-0000-0000-000000000003', '33333333-0000-0000-0000-000000000002',
   'Casa', '20040-020', 'Av. Rio Branco', '200', 'Centro', 'Rio de Janeiro', 'RJ', true),
  ('44444444-0000-0000-0000-000000000004', '33333333-0000-0000-0000-000000000003',
   'Casa', '30130-110', 'Rua da Bahia', '750', 'Centro', 'Belo Horizonte', 'MG', true),
  ('44444444-0000-0000-0000-000000000005', '33333333-0000-0000-0000-000000000004',
   'Casa', '80010-010', 'Rua XV de Novembro', '300', 'Centro', 'Curitiba', 'PR', true)
on conflict (id) do nothing;

-- 8.5 Entregadores
insert into public.entregadores (id, nome, telefone, veiculo, placa) values
  ('55555555-0000-0000-0000-000000000001', 'Roberto Silva',  '(11) 94444-1111', 'Moto Honda CG 160', 'ABC-1234'),
  ('55555555-0000-0000-0000-000000000002', 'Lucas Ferreira', '(11) 95555-2222', 'Moto Yamaha Fazer', 'DEF-5678'),
  ('55555555-0000-0000-0000-000000000003', 'Bruna Alves',    '(11) 96666-3333', 'Bicicleta elétrica', null)
on conflict (id) do nothing;

-- 8.6 Pedidos
insert into public.pedidos
  (id, cliente_id, endereco_id, status, subtotal, taxa_entrega, desconto, observacoes, origem)
values
  ('66666666-0000-0000-0000-000000000001',
   '33333333-0000-0000-0000-000000000001',
   '44444444-0000-0000-0000-000000000001',
   'entregue', 73.80, 5.00, 0.00, 'Sem cebola no X-Burguer', 'app'),

  ('66666666-0000-0000-0000-000000000002',
   '33333333-0000-0000-0000-000000000002',
   '44444444-0000-0000-0000-000000000003',
   'saiu_entrega', 80.90, 7.00, 5.00, null, 'whatsapp'),

  ('66666666-0000-0000-0000-000000000003',
   '33333333-0000-0000-0000-000000000003',
   '44444444-0000-0000-0000-000000000004',
   'em_preparo', 62.00, 8.00, 0.00, 'Pizza bem assada', 'site'),

  ('66666666-0000-0000-0000-000000000004',
   '33333333-0000-0000-0000-000000000004',
   '44444444-0000-0000-0000-000000000005',
   'pendente', 46.00, 5.00, 0.00, null, 'balcao'),

  ('66666666-0000-0000-0000-000000000005',
   '33333333-0000-0000-0000-000000000005',
   null,
   'cancelado', 39.90, 0.00, 0.00, 'Cliente cancelou', 'app')
on conflict (id) do nothing;

-- 8.7 Itens dos pedidos
insert into public.pedido_itens (pedido_id, produto_id, quantidade, preco_unit) values
  -- Pedido 1
  ('66666666-0000-0000-0000-000000000001', '22222222-0000-0000-0000-000000000001', 2, 28.90),
  ('66666666-0000-0000-0000-000000000001', '22222222-0000-0000-0000-000000000005', 2,  6.00),
  ('66666666-0000-0000-0000-000000000001', '22222222-0000-0000-0000-000000000008', 1, 18.00),
  -- Pedido 2
  ('66666666-0000-0000-0000-000000000002', '22222222-0000-0000-0000-000000000002', 2, 39.90),
  ('66666666-0000-0000-0000-000000000002', '22222222-0000-0000-0000-000000000006', 1, 12.00),
  -- Pedido 3
  ('66666666-0000-0000-0000-000000000003', '22222222-0000-0000-0000-000000000004', 1, 62.00),
  -- Pedido 4
  ('66666666-0000-0000-0000-000000000004', '22222222-0000-0000-0000-000000000003', 1, 45.00),
  ('66666666-0000-0000-0000-000000000004', '22222222-0000-0000-0000-000000000005', 1,  6.00),
  -- Pedido 5
  ('66666666-0000-0000-0000-000000000005', '22222222-0000-0000-0000-000000000002', 1, 39.90)
on conflict do nothing;

-- 8.8 Entregas
insert into public.entregas
  (id, pedido_id, entregador_id, status, saiu_em, entregue_em)
values
  ('77777777-0000-0000-0000-000000000001',
   '66666666-0000-0000-0000-000000000001',
   '55555555-0000-0000-0000-000000000001',
   'entregue',
   now() - interval '2 hours',
   now() - interval '1 hour 30 minutes'),

  ('77777777-0000-0000-0000-000000000002',
   '66666666-0000-0000-0000-000000000002',
   '55555555-0000-0000-0000-000000000002',
   'em_rota',
   now() - interval '20 minutes',
   null),

  ('77777777-0000-0000-0000-000000000003',
   '66666666-0000-0000-0000-000000000003',
   null,
   'aguardando',
   null,
   null)
on conflict (id) do nothing;

-- 8.9 Pagamentos
insert into public.pagamentos
  (id, pedido_id, forma, status, valor, troco_para, pago_em)
values
  ('88888888-0000-0000-0000-000000000001',
   '66666666-0000-0000-0000-000000000001',
   'pix', 'aprovado', 78.80, null, now() - interval '2 hours 10 minutes'),

  ('88888888-0000-0000-0000-000000000002',
   '66666666-0000-0000-0000-000000000002',
   'cartao_credito', 'aprovado', 82.90, null, now() - interval '25 minutes'),

  ('88888888-0000-0000-0000-000000000003',
   '66666666-0000-0000-0000-000000000003',
   'dinheiro', 'pendente', 70.00, 100.00, null),

  ('88888888-0000-0000-0000-000000000004',
   '66666666-0000-0000-0000-000000000004',
   'pix', 'pendente', 51.00, null, null),

  ('88888888-0000-0000-0000-000000000005',
   '66666666-0000-0000-0000-000000000005',
   'cartao_debito', 'estornado', 39.90, null, now() - interval '30 minutes')
on conflict (id) do nothing;


-- ─────────────────────────────────────────
-- FIM DO SCRIPT
-- Execute no SQL Editor do Supabase:
-- Dashboard → SQL Editor → New query → Cole e clique em Run
-- ─────────────────────────────────────────
