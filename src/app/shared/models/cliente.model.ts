export interface Cliente {
  id?: string;
  nome: string;
  telefone?: string;
  email?: string;
  documento?: string;
  observacoes?: string;
  ativo?: boolean;
  created_at?: string;
  updated_at?: string;
}
