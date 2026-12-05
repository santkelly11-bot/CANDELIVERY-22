export interface Produto {
  id: string;
  nome: string;
  descricao?: string;
  preco: number;
  estoque: number;
  ativo?: boolean;
}

/** Item temporário usado no wizard (antes de salvar) */
export interface ItemRascunho {
  produto_id: string;
  nome_produto: string;
  preco_unit: number;
  qtd: number;
}

export interface ConsignacaoItem {
  id?: string;
  consignacao_id?: string;
  produto_id: string;
  nome_produto: string;
  qtd_saida: number;
  preco_unit: number;
  qtd_retorno?: number;
}

/** Item usado na tela de contagem/fechamento */
export interface ItemContagem {
  item_id: string;
  produto_id: string;
  nome_produto: string;
  preco_unit: number;
  qtd_saida: number;
  qtd_retorno: number;
}

export interface Consignacao {
  id?: string;
  cliente_id?: string;
  status: 'aberta' | 'fechada' | 'cancelada';
  observacoes?: string;
  valor_total?: number;
  created_at?: string;
  updated_at?: string;
  /** Supabase join */
  clientes?: { nome: string; telefone?: string }[] | { nome: string; telefone?: string };
  consignacao_itens?: ConsignacaoItem[];
}
