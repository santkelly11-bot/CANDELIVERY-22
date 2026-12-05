-- =====================================================
--  Fechamento de Consignações
--  Execute após 001_consignacoes.sql
-- =====================================================

alter table public.consignacao_itens
  add column if not exists qtd_retorno integer;

alter table public.consignacoes
  add column if not exists valor_total numeric(10,2);
