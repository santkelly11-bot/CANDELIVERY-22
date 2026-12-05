import { Injectable } from '@angular/core';
import { SupabaseService } from '../../core/services/supabase.service';
import { Vendedor } from '../../shared/models/vendedor.model';

@Injectable({
  providedIn: 'root'
})
export class VendedoresService {
  private readonly TABLE = 'vendedores';

  constructor(private supabase: SupabaseService) {}

  async getVendedores(): Promise<Vendedor[]> {
    const { data, error } = await this.supabase.client
      .from(this.TABLE)
      .select('*')
      .order('nome', { ascending: true });

    if (error) throw error;
    return data || [];
  }

  async getVendedor(id: string): Promise<Vendedor> {
    const { data, error } = await this.supabase.client
      .from(this.TABLE)
      .select('*')
      .eq('id', id)
      .single();

    if (error) throw error;
    return data;
  }

  async createVendedor(vendedor: Partial<Vendedor>): Promise<Vendedor> {
    const { data, error } = await this.supabase.client
      .from(this.TABLE)
      .insert([vendedor])
      .select()
      .single();

    if (error) throw error;
    return data;
  }

  async updateVendedor(id: string, vendedor: Partial<Vendedor>): Promise<Vendedor> {
    const { data, error } = await this.supabase.client
      .from(this.TABLE)
      .update(vendedor)
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;
    return data;
  }

  async deleteVendedor(id: string): Promise<void> {
    const { error } = await this.supabase.client
      .from(this.TABLE)
      .delete()
      .eq('id', id);

    if (error) throw error;
  }
}