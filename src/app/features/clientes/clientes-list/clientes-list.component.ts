import { Component, inject, OnInit, signal, computed } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ClientesService } from '../clientes.service';
import { Cliente } from '../../../shared/models/cliente.model';

@Component({
  selector: 'app-clientes-list',
  standalone: true,
  imports: [RouterLink],
  template: `
    <div class="page">

      <header class="header">
        <div class="header-row">
          <h1>Clientes</h1>
          @if (!loading()) {
            <span class="badge">{{ clientesFiltrados().length }}</span>
          }
        </div>
        <div class="search-wrap">
          <svg class="search-icon" viewBox="0 0 20 20" fill="none" aria-hidden="true">
            <circle cx="9" cy="9" r="6" stroke="currentColor" stroke-width="1.8"/>
            <path d="M13.5 13.5L17 17" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
          </svg>
          <input
            type="search"
            [value]="busca()"
            (input)="busca.set($any($event.target).value)"
            placeholder="Buscar por nome…"
            class="search-input"
            autocomplete="off"
            autocorrect="off"
            aria-label="Buscar cliente"
          >
          @if (busca()) {
            <button class="search-clear" (click)="busca.set('')" aria-label="Limpar busca">
              <svg viewBox="0 0 20 20" fill="none" width="12" height="12">
                <path d="M5 5l10 10M15 5L5 15" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
              </svg>
            </button>
          }
        </div>
      </header>

      <main class="content">
        @if (loading()) {
          <div class="skeletons">
            @for (i of [1,2,3,4,5]; track i) {
              <div class="skeleton"></div>
            }
          </div>
        } @else if (erro()) {
          <div class="empty">
            <p class="empty-icon">&#9888;</p>
            <p class="empty-msg">{{ erro() }}</p>
            <button class="btn-link" (click)="carregar()">Tentar novamente</button>
          </div>
        } @else if (clientes().length === 0) {
          <div class="empty">
            <p class="empty-icon">&#128101;</p>
            <p class="empty-msg">Nenhum cliente cadastrado.</p>
            <p class="empty-hint">Toque em <b>+</b> para começar.</p>
          </div>
        } @else if (clientesFiltrados().length === 0) {
          <div class="empty">
            <p class="empty-icon">&#128269;</p>
            <p class="empty-msg">Nenhum resultado para <b>"{{ busca() }}"</b>.</p>
            <button class="btn-link" (click)="busca.set('')">Limpar busca</button>
          </div>
        } @else {
          <ul class="list" role="list">
            @for (c of clientesFiltrados(); track c.id) {
              <li class="card" [routerLink]="['/clientes/editar', c.id]" role="listitem">
                <div class="avatar" [style.background]="avatarColor(c.nome)">
                  {{ iniciais(c.nome) }}
                </div>
                <div class="info">
                  <span class="nome">{{ c.nome }}</span>
                  @if (c.telefone) {
                    <span class="meta">{{ c.telefone }}</span>
                  }
                  @if (c.email) {
                    <span class="meta">{{ c.email }}</span>
                  }
                </div>
                <svg class="chevron" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <path d="M9 18l6-6-6-6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                </svg>
              </li>
            }
          </ul>
        }
      </main>

      <button class="fab" routerLink="/clientes/novo" aria-label="Novo cliente">
        <svg viewBox="0 0 24 24" fill="none" width="28" height="28" aria-hidden="true">
          <path d="M12 5v14M5 12h14" stroke="white" stroke-width="2.5" stroke-linecap="round"/>
        </svg>
      </button>

    </div>
  `,
  styles: [`
    :host { display: block; background: #f5f7fa; min-height: 100vh; }

    .page { max-width: 600px; margin: 0 auto; padding-bottom: 96px; }

    /* ── HEADER ── */
    .header {
      position: sticky; top: 0; z-index: 10;
      background: #f5f7fa; padding: 20px 16px 12px;
      border-bottom: 1px solid #e5e7eb;
    }
    .header-row { display: flex; align-items: center; gap: 10px; margin-bottom: 12px; }
    h1 { font-size: 26px; font-weight: 700; color: #111827; margin: 0; flex: 1; }
    .badge {
      background: #2563eb; color: white;
      font-size: 13px; font-weight: 600;
      padding: 2px 9px; border-radius: 20px; min-width: 26px; text-align: center;
    }

    /* ── SEARCH ── */
    .search-wrap { position: relative; display: flex; align-items: center; }
    .search-icon {
      position: absolute; left: 14px; width: 18px; height: 18px;
      color: #9ca3af; pointer-events: none;
    }
    .search-input {
      width: 100%; box-sizing: border-box;
      padding: 12px 44px 12px 42px; font-size: 16px;
      background: white; border: 1.5px solid #e5e7eb; border-radius: 12px;
      outline: none; -webkit-appearance: none; transition: border-color .2s;
    }
    .search-input:focus { border-color: #2563eb; }
    .search-input::-webkit-search-cancel-button { display: none; }
    .search-clear {
      position: absolute; right: 12px;
      background: #e5e7eb; border: none; border-radius: 50%;
      width: 24px; height: 24px; padding: 0; cursor: pointer;
      display: flex; align-items: center; justify-content: center;
    }
    .search-clear svg { color: #6b7280; }

    /* ── CONTENT ── */
    .content { padding: 14px 16px 0; }

    /* ── SKELETONS ── */
    .skeletons { display: flex; flex-direction: column; gap: 10px; }
    .skeleton {
      height: 72px;
      background: linear-gradient(90deg, #e5e7eb 25%, #f3f4f6 50%, #e5e7eb 75%);
      background-size: 200% 100%; border-radius: 14px;
      animation: shimmer 1.4s ease-in-out infinite;
    }
    @keyframes shimmer {
      0%   { background-position: 200% 0; }
      100% { background-position: -200% 0; }
    }

    /* ── EMPTY STATES ── */
    .empty { text-align: center; padding: 64px 24px; }
    .empty-icon { font-size: 48px; margin: 0 0 12px; }
    .empty-msg { font-size: 16px; color: #374151; margin: 0 0 6px; }
    .empty-hint { font-size: 14px; color: #6b7280; margin: 0; }
    .btn-link {
      background: none; border: none; color: #2563eb;
      font-size: 14px; font-weight: 600; cursor: pointer;
      padding: 8px 16px; border-radius: 8px; margin-top: 8px;
    }
    .btn-link:active { background: #eff6ff; }

    /* ── LIST ── */
    .list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 10px; }
    .card {
      display: flex; align-items: center; gap: 14px;
      background: white; border-radius: 14px; padding: 14px 12px 14px 14px;
      box-shadow: 0 1px 4px rgba(0,0,0,.06); cursor: pointer;
      transition: transform .15s;
    }
    .card:active { transform: scale(0.98); background: #f9fafb; }

    /* ── AVATAR ── */
    .avatar {
      flex-shrink: 0; width: 44px; height: 44px; border-radius: 22px;
      display: flex; align-items: center; justify-content: center;
      color: white; font-size: 15px; font-weight: 700; letter-spacing: .5px;
    }

    /* ── INFO ── */
    .info { flex: 1; display: flex; flex-direction: column; gap: 2px; min-width: 0; }
    .nome {
      font-size: 16px; font-weight: 600; color: #111827;
      white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
    }
    .meta {
      font-size: 13px; color: #6b7280;
      white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
    }

    /* ── CHEVRON ── */
    .chevron { flex-shrink: 0; width: 20px; height: 20px; color: #d1d5db; }

    /* ── FAB ── */
    .fab {
      position: fixed; bottom: 88px; right: 24px;
      width: 58px; height: 58px; border-radius: 29px;
      background: #2563eb; border: none;
      display: flex; align-items: center; justify-content: center;
      box-shadow: 0 4px 16px rgba(37,99,235,.45); cursor: pointer;
      z-index: 50; transition: transform .15s, background .15s;
    }
    .fab:active { transform: scale(0.93); background: #1d4ed8; }
  `]
})
export class ClientesListComponent implements OnInit {
  private svc = inject(ClientesService);

  clientes = signal<Cliente[]>([]);
  loading  = signal(true);
  erro     = signal<string | null>(null);
  busca    = signal('');

  clientesFiltrados = computed(() => {
    const q = this.busca().toLowerCase().trim();
    if (!q) return this.clientes();
    return this.clientes().filter(c => c.nome.toLowerCase().includes(q));
  });

  ngOnInit() {
    this.carregar();
  }

  async carregar() {
    try {
      this.loading.set(true);
      this.erro.set(null);
      this.clientes.set(await this.svc.getClientes());
    } catch {
      this.erro.set('Falha ao carregar clientes. Verifique a conexão.');
    } finally {
      this.loading.set(false);
    }
  }

  iniciais(nome: string): string {
    return nome.trim().split(/\s+/).slice(0, 2).map(p => p[0].toUpperCase()).join('');
  }

  avatarColor(nome: string): string {
    const palette = ['#2563eb','#7c3aed','#db2777','#059669','#d97706','#dc2626','#0891b2','#65a30d'];
    let h = 0;
    for (const ch of nome) h = (h * 31 + ch.charCodeAt(0)) & 0xffffffff;
    return palette[Math.abs(h) % palette.length];
  }
}
