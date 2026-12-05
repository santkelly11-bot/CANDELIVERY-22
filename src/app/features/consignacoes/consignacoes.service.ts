import { Injectable } from '@angular/core';
import { SupabaseService } from '../../core/services/supabase.service';
import { Consignacao, ConsignacaoItem, ItemContagem, ItemRascunho, Produto } from '../../shared/models/consignacao.model';

@Injectable({ providedIn: 'root' })
export class ConsignacoesService {
  constructor(private supabase: SupabaseService) {}

  // ── Produtos ──────────────────────────────────────
  async getProdutos(): Promise<Produto[]> {
    const { data, error } = await this.supabase.client
      .from('produtos')
      .select('id, nome, descricao, preco, estoque')
      .order('nome');
    if (error) throw error;
    const lista = (data ?? []) as Produto[];
    console.log('[ConsignacoesService] getProdutos →', lista.length, 'produto(s)', lista);
    return lista;
  }

  // ── Consignações ──────────────────────────────────
  async getAll(): Promise<Consignacao[]> {
    const { data, error } = await this.supabase.client
      .from('consignacoes')
      .select(`
        id, status, observacoes, created_at,
        clientes(nome, telefone),
        consignacao_itens(qtd_saida, preco_unit)
      `)
      .order('created_at', { ascending: false });
    if (error) throw error;
    return (data ?? []) as Consignacao[];
  }

  /**
   * Cria consignação + itens de forma sequencial.
   * Retorna o UUID criado.
   */
  async criar(
    clienteId: string,
    itens: ItemRascunho[],
    observacoes = ''
  ): Promise<string> {
    const { data: c, error: e1 } = await this.supabase.client
      .from('consignacoes')
      .insert({ cliente_id: clienteId, status: 'aberta', observacoes })
      .select('id')
      .single();
    if (e1) throw e1;

    const rows: Omit<ConsignacaoItem, 'id'>[] = itens.map(i => ({
      consignacao_id: c.id,
      produto_id:     i.produto_id,
      nome_produto:   i.nome_produto,
      qtd_saida:      i.qtd,
      preco_unit:     i.preco_unit,
    }));

    const { error: e2 } = await this.supabase.client
      .from('consignacao_itens')
      .insert(rows);
    if (e2) throw e2;

    return c.id as string;
  }

  // ── Busca individual ──────────────────────────────
  async getById(id: string): Promise<Consignacao> {
    const { data, error } = await this.supabase.client
      .from('consignacoes')
      .select(`
        id, status, observacoes, created_at, cliente_id, valor_total,
        clientes(nome, telefone),
        consignacao_itens(id, produto_id, nome_produto, qtd_saida, preco_unit, qtd_retorno)
      `)
      .eq('id', id)
      .single();
    if (error) throw error;
    return data as unknown as Consignacao;
  }

  // ── Fechamento ────────────────────────────────────
  async fechar(id: string, contagens: ItemContagem[]): Promise<void> {
    for (const c of contagens) {
      if (!c.item_id) continue;
      const { error } = await this.supabase.client
        .from('consignacao_itens')
        .update({ qtd_retorno: c.qtd_retorno })
        .eq('id', c.item_id);
      if (error) throw error;
    }
    const valorTotal = contagens.reduce(
      (s, c) => s + (c.qtd_saida - c.qtd_retorno) * c.preco_unit, 0
    );
    const { error } = await this.supabase.client
      .from('consignacoes')
      .update({ status: 'fechada', valor_total: valorTotal })
      .eq('id', id);
    if (error) throw error;
  }

  // ── Helpers ───────────────────────────────────────
  totalConsignacao(c: Consignacao): number {
    return (c.consignacao_itens ?? []).reduce(
      (s, i) => s + i.qtd_saida * i.preco_unit, 0
    );
  }
}
