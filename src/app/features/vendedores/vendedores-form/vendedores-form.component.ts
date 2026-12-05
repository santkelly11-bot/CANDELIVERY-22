import { Component, inject, OnInit, signal } from '@angular/core';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { VendedoresService } from '../vendedores.service';
import { Vendedor } from '../../../shared/models/vendedor.model';

@Component({
  selector: 'app-vendedores-form',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <div class="page">

      <header class="header">
        <button class="back" routerLink="/vendedores" aria-label="Voltar">
          <svg viewBox="0 0 24 24" fill="none" width="24" height="24" aria-hidden="true">
            <path d="M15 18l-6-6 6-6" stroke="currentColor" stroke-width="2.2"
                  stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
        </button>
        <h1>{{ isEditing() ? 'Editar Vendedor' : 'Novo Vendedor' }}</h1>
      </header>

      <form [formGroup]="form" (ngSubmit)="salvar()" class="form" novalidate>

        <section class="section">

          <div class="field">
            <label for="nome">Nome <span class="req">*</span></label>
            <input
              id="nome" type="text"
              formControlName="nome"
              placeholder="Nome completo"
              autocomplete="name"
              [class.invalid]="tocado('nome') && invalido('nome')"
            >
            @if (tocado('nome') && invalido('nome')) {
              <span class="err">
                {{ form.get('nome')?.errors?.['required'] ? 'Nome é obrigatório.' : 'Mínimo 3 caracteres.' }}
              </span>
            }
          </div>

          <div class="field">
            <label for="telefone">Telefone</label>
            <input
              id="telefone" type="tel"
              formControlName="telefone"
              placeholder="(00) 00000-0000"
              autocomplete="tel"
              inputmode="tel"
            >
          </div>

          <div class="field">
            <label for="email">E-mail</label>
            <input
              id="email" type="email"
              formControlName="email"
              placeholder="email@exemplo.com"
              autocomplete="email"
              inputmode="email"
              [class.invalid]="tocado('email') && invalido('email')"
            >
            @if (tocado('email') && invalido('email')) {
              <span class="err">E-mail inválido.</span>
            }
          </div>

          <div class="field">
            <label for="cpf">CPF</label>
            <input
              id="cpf" type="text"
              formControlName="cpf"
              placeholder="000.000.000-00"
              inputmode="numeric"
            >
          </div>

          <div class="field last check-field">
            <label for="ativo">Vendedor ativo</label>
            <input id="ativo" type="checkbox" formControlName="ativo">
          </div>

        </section>

        <div class="actions">
          <button type="submit" class="btn-primary" [disabled]="form.invalid || saving()">
            @if (saving()) { Salvando… }
            @else { {{ isEditing() ? 'Salvar alterações' : 'Cadastrar vendedor' }} }
          </button>
          @if (isEditing()) {
            <button type="button" class="btn-danger" (click)="excluir()" [disabled]="saving()">
              Excluir vendedor
            </button>
          }
        </div>

      </form>
    </div>
  `,
  styles: [`
    :host { display: block; background: #f5f7fa; min-height: 100vh; }

    .page { max-width: 600px; margin: 0 auto; padding-bottom: 40px; }

    /* ── HEADER ── */
    .header {
      display: flex; align-items: center; gap: 4px;
      padding: 16px 16px 10px; background: #f5f7fa;
      position: sticky; top: 0; z-index: 10;
      border-bottom: 1px solid #e5e7eb;
    }
    .back {
      background: none; border: none; padding: 8px; margin-left: -8px;
      cursor: pointer; color: #2563eb; border-radius: 8px; flex-shrink: 0;
    }
    .back:active { background: #eff6ff; }
    h1 { font-size: 22px; font-weight: 700; color: #111827; margin: 0; }

    /* ── FORM ── */
    .form { padding: 20px 16px 0; display: flex; flex-direction: column; gap: 20px; }

    /* ── SECTION (card) ── */
    .section {
      background: white; border-radius: 16px;
      padding: 0 16px; box-shadow: 0 1px 4px rgba(0,0,0,.06);
    }
    .field {
      padding: 14px 0;
      border-bottom: 1px solid #f3f4f6;
    }
    .field.last { border-bottom: none; }

    label {
      display: block; font-size: 11px; font-weight: 700;
      color: #9ca3af; text-transform: uppercase; letter-spacing: .6px;
      margin-bottom: 5px;
    }
    .req { color: #ef4444; }

    input, textarea {
      width: 100%; box-sizing: border-box;
      padding: 2px 0; font-size: 16px;
      background: transparent; border: none; outline: none;
      color: #111827; resize: vertical;
      -webkit-appearance: none;
    }
    input.invalid { color: #ef4444; }
    .err { display: block; font-size: 12px; color: #ef4444; margin-top: 4px; }

    .check-field { display: flex; align-items: center; justify-content: space-between; }
    .check-field label { margin-bottom: 0; }
    .check-field input { width: 22px; height: 22px; accent-color: #2563eb; cursor: pointer; }

    /* ── ACTIONS ── */
    .actions { display: flex; flex-direction: column; gap: 12px; }
    .btn-primary, .btn-danger {
      width: 100%; padding: 17px; border-radius: 14px;
      font-size: 16px; font-weight: 600; cursor: pointer; border: none;
      transition: opacity .2s, transform .1s;
    }
    .btn-primary:disabled, .btn-danger:disabled { opacity: .55; cursor: not-allowed; }
    .btn-primary:active:not(:disabled), .btn-danger:active:not(:disabled) { transform: scale(0.98); }
    .btn-primary { background: #2563eb; color: white; box-shadow: 0 4px 12px rgba(37,99,235,.3); }
    .btn-primary:active:not(:disabled) { background: #1d4ed8; }
    .btn-danger { background: white; color: #ef4444; border: 1.5px solid #fecaca; }
    .btn-danger:active:not(:disabled) { background: #fff5f5; }
  `]
})
export class VendedoresFormComponent implements OnInit {
  private fb   = inject(FormBuilder);
  private svc  = inject(VendedoresService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);

  isEditing = signal(false);
  saving    = signal(false);
  private vendedorId: string | null = null;

  form = this.fb.group({
    nome:     ['', [Validators.required, Validators.minLength(3)]],
    telefone: [''],
    email:    ['', [Validators.email]],
    cpf:      [''],
    ativo:    [true]
  });

  ngOnInit() {
    this.vendedorId = this.route.snapshot.paramMap.get('id');
    if (this.vendedorId) {
      this.isEditing.set(true);
      this.carregarVendedor(this.vendedorId);
    }
  }

  tocado(f: string) { return this.form.get(f)?.touched; }
  invalido(f: string) { return this.form.get(f)?.invalid; }

  async carregarVendedor(id: string) {
    try {
      const v = await this.svc.getVendedor(id);
      this.form.patchValue(v);
    } catch {
      alert('Erro ao carregar dados do vendedor.');
      this.router.navigate(['/vendedores']);
    }
  }

  async salvar() {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    this.saving.set(true);
    try {
      const dados = this.form.value as Partial<Vendedor>;
      if (this.isEditing() && this.vendedorId) {
        await this.svc.updateVendedor(this.vendedorId, dados);
      } else {
        await this.svc.createVendedor(dados);
      }
      this.router.navigate(['/vendedores']);
    } catch {
      alert('Erro ao salvar vendedor. Tente novamente.');
    } finally {
      this.saving.set(false);
    }
  }

  async excluir() {
    if (!this.vendedorId) return;
    if (!confirm('Excluir este vendedor? Esta ação não pode ser desfeita.')) return;
    this.saving.set(true);
    try {
      await this.svc.deleteVendedor(this.vendedorId);
      this.router.navigate(['/vendedores']);
    } catch {
      alert('Erro ao excluir vendedor.');
    } finally {
      this.saving.set(false);
    }
  }
}