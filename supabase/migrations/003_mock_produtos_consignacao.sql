-- =====================================================
--  Produtos mock para testar o fluxo de consignação
--  Execute no SQL Editor do Supabase
-- =====================================================

-- Garante que a tabela produtos existe e insere produtos simples
-- (sem categoria_id, caso a coluna seja nullable, ou usando uma categoria existente)

insert into public.produtos (id, nome, descricao, preco, estoque)
values
  ('aaaaaaaa-0000-0000-0000-000000000001', 'Pão de Mel',          'Unidade 80g recheada com doce de leite',    5.00,  200),
  ('aaaaaaaa-0000-0000-0000-000000000002', 'Brigadeiro Gourmet',  'Unidade 50g com cobertura de granulado',    4.50,  300),
  ('aaaaaaaa-0000-0000-0000-000000000003', 'Bolo de Cenoura 500g','Fatia individual em embalagem selada',      12.00, 100),
  ('aaaaaaaa-0000-0000-0000-000000000004', 'Quindim',             'Unidade 60g, receita tradicional',          6.00,  150),
  ('aaaaaaaa-0000-0000-0000-000000000005', 'Bolo de Rolo 200g',   'Recheio de goiabada, embalagem individual', 14.00,  80),
  ('aaaaaaaa-0000-0000-0000-000000000006', 'Cookie de Chocolate', 'Unidade 70g com gotas de chocolate',        7.00,  250),
  ('aaaaaaaa-0000-0000-0000-000000000007', 'Doce de Leite 250g',  'Pote artesanal, cremoso',                  18.00,  60),
  ('aaaaaaaa-0000-0000-0000-000000000008', 'Beijinho',            'Unidade 40g com açúcar e coco',             3.50,  400)
on conflict (id) do update
  set nome      = excluded.nome,
      descricao = excluded.descricao,
      preco     = excluded.preco,
      estoque   = excluded.estoque;
