-- =====================================================
--  FIX MÍNIMO — Cole no Supabase SQL Editor e clique RUN
--  Dashboard → SQL Editor → New query → cole → Run
--  https://supabase.com/dashboard/project/kzcpnffettrewrzpwarf/sql
-- =====================================================

-- Cria policy RLS aberta para produtos (idempotente — pode rodar mais de uma vez)
do $$ begin
  if not exists (
    select 1 from pg_policies
     where tablename = 'produtos'
       and policyname = 'produtos: acesso total'
  ) then
    execute 'create policy "produtos: acesso total"
      on public.produtos for all using (true) with check (true)';
  end if;
end $$;
