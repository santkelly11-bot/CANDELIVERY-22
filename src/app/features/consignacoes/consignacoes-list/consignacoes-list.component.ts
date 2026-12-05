import { Component, inject, OnInit, signal, computed } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ConsignacoesService } from '../consignacoes.service';
import { Consignacao } from '../../../shared/models/consignacao.model';

@Component({
  selector: 'app-consignacoes-list',
  standalone: true,
  imports: [RouterLink],
  template: `
    <div class="page">

      <!-- HEADER -->
      <header class="header">
        <button class="back" routerLink="/clientes" aria-label="Voltar">
          <svg viewBox="0 0 24 24" fill="none" width="22" height="22">
            <path d="M15 18l-6-6 6-6" stroke="currentColor" stroke-width="2.2"
                  stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
        </button>
        <h1>Consignações</h1>
        @if (!carregando()) {
          <span class="badge">{{ filtradas().length }}</span>
        }
      </header>

      <!-- FILTRO DE STATUS -->
      <div class="tabs">
        @for (t of tabs; track t.value) {
          <button class="tab" [class.active]="filtro() === t.value"
                  (click)="filtro.set(t.value)">
            {{ t.label }}
          </button>
        }
      </div>

      <!-- CONTEÚDO -->
      <main class="content">
        @if (carregando()) {
          <div class="skeletons">
            @for (i of [1,2,3,4]; track i) { <div class="skeleton"></div> }
          </div>
        } @else if (erro()) {
          <div class="empty">
            <p class="ei">&#9888;</p>
            <p class="em">{{ erro() }}</p>
            <button class="btn-link" (click)="carregar()">Tentar novamente</button>
          </div>
        } @else if (filtradas().length === 0) {
          <div class="empty">
            <p class="ei">&#128230;</p>
            <p class="em">Nenhuma consignação {{ filtro() !== 'todas' ? filtro() : '' }}.</p>
            <p class="eh">Toque em <b>+</b> para criar.</p>
          </div>
        } @else {
          <ul class="list" role="list">
            @for (c of filtradas(); track c.id) {
              <li class="card">
                <div class="card-top">
                  <div class="avatar" [style.background]="cor(clienteNome(c))">
                    {{ iniciais(clienteNome(c)) }}
                  </div>
                  <div class="info">
                    <span class="nome">{{ clienteNome(c) }}</span>
                    <span class="meta">
                      {{ (c.consignacao_itens?.length ?? 0) }} produto{{ (c.consignacao_itens?.length ?? 0) !== 1 ? 's' : '' }}
                      &nbsp;·&nbsp;
                      {{ fmt(total(c)) }}
                    </span>
                  </div>
                  <span class="status" [class]="c.status">{{ statusLabel(c.status) }}</span>
                </div>
                @if (c.observacoes) {
                  <p class="obs">{{ c.observacoes }}</p>
                }
                <div class="card-footer">
                  <span class="data">{{ dataRelativa(c.created_at) }}</span>
                  @if (c.status === 'aberta') {
                    <a class="fechar-link" [routerLink]="['/consignacoes/fechar', c.id]">
                      <svg viewBox="0 0 24 24" fill="none" width="14" height="14">
                        <path d="M9 12l2 2 4-4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
                        <circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="1.8"/>
                      </svg>
                      Fazer contagem
                    </a>
                  }
                </div>
              </li>
            }
          </ul>
        }
      </main>

      <!-- FAB -->
      <button class="fab" routerLink="/consignacoes/nova" aria-label="Nova consignação">
        <svg viewBox="0 0 24 24" fill="none" width="28" height="28">
          <path d="M12 5v14M5 12h14" stroke="white" stroke-width="2.5" stroke-linecap="round"/>
        </svg>
      </button>

    </div>
  `,
  styles: [`
    :host { display: block; background: #f5f7fa; min-height: 100vh; }
    .page { max-width: 600px; margin: 0 auto; padding-bottom: 96px; }

    /* HEADER */
    .header {
      display: flex; align-items: center; gap: 8px;
      position: sticky; top: 0; z-index: 10;
      background: #f5f7fa; padding: 20px 16px 12px;
      border-bottom: 1px solid #e5e7eb;
    }
    .back {
      background: none; border: none; padding: 6px; margin-left: -6px;
      cursor: pointer; color: #2563eb; border-radius: 8px; flex-shrink: 0;
    }
    .back:active { background: #eff6ff; }
    h1 { font-size: 24px; font-weight: 700; color: #111827; margin: 0; flex: 1; }
    .badge {
      background: #2563eb; color: white; font-size: 13px; font-weight: 600;
      padding: 2px 9px; border-radius: 20px;
    }

    /* TABS */
    .tabs {
      display: flex; gap: 8px; padding: 12px 16px 0;
      overflow-x: auto; scrollbar-width: none;
    }
    .tabs::-webkit-scrollbar { display: none; }
    .tab {
      flex-shrink: 0; padding: 7px 16px; border-radius: 20px;
      font-size: 14px; font-weight: 500; border: 1.5px solid #e5e7eb;
      background: white; color: #6b7280; cursor: pointer; transition: all .15s;
    }
    .tab.active { background: #2563eb; border-color: #2563eb; color: white; font-weight: 600; }

    /* CONTENT */
    .content { padding: 14px 16px 0; }

    /* SKELETONS */
    .skeletons { display: flex; flex-direction: column; gap: 10px; }
    .skeleton {
      height: 82px;
      background: linear-gradient(90deg,#e5e7eb 25%,#f3f4f6 50%,#e5e7eb 75%);
      background-size: 200% 100%; border-radius: 14px;
      animation: shimmer 1.4s ease-in-out infinite;
    }
    @keyframes shimmer { 0%{background-position:200% 0} 100%{background-position:-200% 0} }

    /* EMPTY */
    .empty { text-align: center; padding: 64px 24px; }
    .ei { font-size: 48px; margin: 0 0 12px; }
    .em { font-size: 16px; color: #374151; margin: 0 0 6px; }
    .eh { font-size: 14px; color: #6b7280; margin: 0; }
    .btn-link {
      background: none; border: none; color: #2563eb; font-size: 14px;
      font-weight: 600; cursor: pointer; padding: 8px 16px;
      border-radius: 8px; margin-top: 8px;
    }
    .btn-link:active { background: #eff6ff; }

    /* LIST */
    .list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 10px; }
    .card {
      background: white; border-radius: 14px; padding: 14px;
      box-shadow: 0 1px 4px rgba(0,0,0,.06);
    }
    .card-top { display: flex; align-items: center; gap: 12px; }

    /* AVATAR */
    .avatar {
      flex-shrink: 0; width: 42px; height: 42px; border-radius: 21px;
      display: flex; align-items: center; justify-content: center;
      color: white; font-size: 14px; font-weight: 700;
    }

    /* INFO */
    .info { flex: 1; min-width: 0; }
    .nome { display: block; font-size: 15px; font-weight: 600; color: #111827; }
    .meta { display: block; font-size: 13px; color: #6b7280; margin-top: 2px; }

    /* STATUS BADGE */
    .status {
      flex-shrink: 0; font-size: 11px; font-weight: 700; padding: 3px 9px;
      border-radius: 12px; text-transform: uppercase; letter-spacing: .4px;
    }
    .status.aberta    { background: #dcfce7; color: #15803d; }
    .status.fechada   { background: #f3f4f6; color: #6b7280; }
    .status.cancelada { background: #fee2e2; color: #dc2626; }

    /* EXTRAS */
    .obs  { font-size: 13px; color: #6b7280; margin: 8px 0 0; font-style: italic; }
    .card-footer { display: flex; align-items: center; justify-content: space-between; margin-top: 8px; }
    .data { font-size: 12px; color: #9ca3af; }
    .fechar-link {
      display: inline-flex; align-items: center; gap: 4px;
      font-size: 12px; font-weight: 600; color: #059669;
      text-decoration: none; padding: 4px 10px;
      background: #f0fdf4; border-radius: 20px;
      border: 1px solid #bbf7d0; transition: background .15s;
    }
    .fechar-link:active { background: #dcfce7; }

    /* FAB */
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
export class ConsignacoesListComponent implements OnInit {
  private svc = inject(ConsignacoesService);

  lista      = signal<Consignacao[]>([]);
  carregando = signal(true);
  erro       = signal<string | null>(null);
  filtro     = signal<'todas' | 'aberta' | 'fechada' | 'cancelada'>('todas');

  tabs = [
    { label: 'Todas',     value: 'todas'     as const },
    { label: 'Abertas',   value: 'aberta'    as const },
    { label: 'Fechadas',  value: 'fechada'   as const },
    { label: 'Canceladas',value: 'cancelada' as const },
  ];

  filtradas = computed(() => {
    const f = this.filtro();
    return f === 'todas' ? this.lista() : this.lista().filter(c => c.status === f);
  });

  ngOnInit() { this.carregar(); }

  async carregar() {
    try {
      this.carregando.set(true);
      this.erro.set(null);
      this.lista.set(await this.svc.getAll());
    } catch {
      this.erro.set('Falha ao carregar consignações.');
    } finally {
      this.carregando.set(false);
    }
  }

  clienteNome(c: Consignacao): string {
    return (c.clientes as any)?.nome ?? '—';
  }

  total(c: Consignacao): number { return this.svc.totalConsignacao(c); }

  statusLabel(s: string) {
    return { aberta: 'Aberta', fechada: 'Fechada', cancelada: 'Cancelada' }[s] ?? s;
  }

  iniciais(nome: string) {
    return nome.trim().split(/\s+/).slice(0, 2).map(p => p[0].toUpperCase()).join('');
  }

  cor(nome: string) {
    const p = ['#2563eb','#7c3aed','#db2777','#059669','#d97706','#dc2626','#0891b2'];
    let h = 0;
    for (const ch of nome) h = (h * 31 + ch.charCodeAt(0)) & 0xffffffff;
    return p[Math.abs(h) % p.length];
  }

  fmt(v: number) {
    return v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  }

  dataRelativa(iso?: string): string {
    if (!iso) return '';
    const diff = Date.now() - new Date(iso).getTime();
    const min = Math.floor(diff / 60000);
    if (min < 60) return `há ${min} min`;
    const h = Math.floor(min / 60);
    if (h < 24) return `há ${h}h`;
    const d = Math.floor(h / 24);
    return `há ${d} dia${d !== 1 ? 's' : ''}`;
  }
}
