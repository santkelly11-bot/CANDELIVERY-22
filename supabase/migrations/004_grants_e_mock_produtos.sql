-- =====================================================
--  Grants + mock de produtos
--  Execute no Supabase SQL Editor (Dashboard → SQL Editor)
-- =====================================================

-- 1. Concede INSERT / UPDATE / DELETE ao role anon
--    (por padrão o Supabase só libera SELECT para anon)
grant select, insert, update, delete
  on table public.produtos             to anon;
grant select, insert, update, delete
  on table public.clientes             to anon;
grant select, insert, update, delete
  on table public.consignacoes         to anon;
grant select, insert, update, delete
  on table public.consignacao_itens    to anon;

-- 2. RLS policies abertas (necessário para anon ler/escrever)
--    Se já existirem, o "if not exists" evita erro
do $$ begin
  if not exists (
    select 1 from pg_policies
    where tablename = 'produtos' and policyname = 'produtos: acesso total'
  ) then
    execute 'create policy "produtos: acesso total"
      on public.produtos for all using (true) with check (true)';
  end if;

  if not exists (
    select 1 from pg_policies
    where tablename = 'clientes' and policyname = 'clientes: acesso total'
  ) then
    execute 'create policy "clientes: acesso total"
      on public.clientes for all using (true) with check (true)';
  end if;

  if not exists (
    select 1 from pg_policies
    where tablename = 'consignacoes' and policyname = 'consignacoes: acesso total'
  ) then
    execute 'create policy "consignacoes: acesso total"
      on public.consignacoes for all using (true) with check (true)';
  end if;

  if not exists (
    select 1 from pg_policies
    where tablename = 'consignacao_itens' and policyname = 'consignacao_itens: acesso total'
  ) then
    execute 'create policy "consignacao_itens: acesso total"
      on public.consignacao_itens for all using (true) with check (true)';
  end if;
end $$;

-- 2. Insere os produtos mock para testar o fluxo
insert into public.produtos (id, nome, descricao, preco, estoque)
values
  ('aaaaaaaa-0000-0000-0000-000000000001', 'Pão de Mel',          'Unidade 80g recheada com doce de leite',    5.00,  200),
  ('aaaaaaaa-0000-0000-0000-000000000002', 'Brigadeiro Gourmet',  'Unidade 50g com cobertura de granulado',    4.50,  300),
  ('aaaaaaaa-0000-0000-0000-000000000003', 'Bolo de Cenoura 500g','Fatia individual em embalagem selada',      12.00, 100),
  ('aaaaaaaa-0000-0000-0000-000000000004', 'Quindim',             'Unidade 60g, receita tradicional',          6.00,  150),
  ('aaaaaaaa-0000-0000-0000-000000000005', 'Bolo de Rolo 200g',   'Recheio de goiabada, embalagem individual', 14.00,  80),
  ('aaaaaaaa-0000-0000-0000-000000000006', 'Cookie de Chocolate', 'Unidade 70g com gotas de chocolate',        7.00,  250),
  ('aaaaaaaa-0000-0000-0000-000000000007', 'Doce de Leite 250g',  'Pote artesanal cremoso',                   18.00,  60),
  ('aaaaaaaa-0000-0000-0000-000000000008', 'Beijinho',            'Unidade 40g com açúcar e coco',             3.50,  400)
on conflict (id) do update
  set nome      = excluded.nome,
      descricao = excluded.descricao,
      preco     = excluded.preco,
      estoque   = excluded.estoque;
