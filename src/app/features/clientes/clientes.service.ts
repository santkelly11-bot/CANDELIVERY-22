import { Injectable } from '@angular/core';
import { SupabaseService } from '../../core/services/supabase.service';
import { Cliente } from '../../shared/models/cliente.model';

@Injectable({
  providedIn: 'root'
})
export class ClientesService {
  private readonly TABLE = 'clientes';

  constructor(private supabase: SupabaseService) {}

  async getClientes(): Promise<Cliente[]> {
    const { data, error } = await this.supabase.client
      .from(this.TABLE)
      .select('*')
      .order('nome', { ascending: true });

    if (error) throw error;
    return data || [];
  }

  async getCliente(id: string): Promise<Cliente> {
    const { data, error } = await this.supabase.client
      .from(this.TABLE)
      .select('*')
      .eq('id', id)
      .single();

    if (error) throw error;
    return data;
  }

  async createCliente(cliente: Partial<Cliente>): Promise<Cliente> {
    const { data, error } = await this.supabase.client
      .from(this.TABLE)
      .insert([cliente])
      .select()
      .single();

    if (error) throw error;
    return data;
  }

  async updateCliente(id: string, cliente: Partial<Cliente>): Promise<Cliente> {
    const { data, error } = await this.supabase.client
      .from(this.TABLE)
      .update(cliente)
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;
    return data;
  }

  async deleteCliente(id: string): Promise<void> {
    const { error } = await this.supabase.client
      .from(this.TABLE)
      .delete()
      .eq('id', id);

    if (error) throw error;
  }
}
