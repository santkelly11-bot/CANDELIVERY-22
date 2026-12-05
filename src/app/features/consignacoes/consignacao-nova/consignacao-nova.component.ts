import { Component, inject, OnInit, signal, computed } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { ClientesService } from '../../clientes/clientes.service';
import { ConsignacoesService } from '../consignacoes.service';
import { Cliente } from '../../../shared/models/cliente.model';
import { ItemRascunho, Produto } from '../../../shared/models/consignacao.model';

type Step = 1 | 2 | 3;

@Component({
  selector: 'app-consignacao-nova',
  standalone: true,
  imports: [RouterLink],
  template: `
    <div class="page">

      <!-- ══ HEADER ══ -->
      <header class="header">
        <button class="back" (click)="voltar()" aria-label="Voltar">
          <svg viewBox="0 0 24 24" fill="none" width="22" height="22">
            <path d="M15 18l-6-6 6-6" stroke="currentColor" stroke-width="2.2"
                  stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
        </button>
        <div class="header-text">
          <h1>Nova Consignação</h1>
          <span class="step-label">Passo {{ step() }} de 3</span>
        </div>
      </header>

      <!-- ══ STEPPER ══ -->
      <div class="stepper">
        <div class="dot" [class.done]="step() >= 1">1</div>
        <div class="line" [class.done]="step() >= 2"></div>
        <div class="dot" [class.done]="step() >= 2">2</div>
        <div class="line" [class.done]="step() >= 3"></div>
        <div class="dot" [class.done]="step() >= 3">3</div>
      </div>

      <!-- ════════════════════════════════════
           PASSO 1 — SELECIONAR CLIENTE
      ════════════════════════════════════ -->
      @if (step() === 1) {
        <div class="step-content">
          <p class="step-title">Selecionar cliente</p>

          <div class="search-wrap">
            <svg class="search-icon" viewBox="0 0 20 20" fill="none">
              <circle cx="9" cy="9" r="6" stroke="currentColor" stroke-width="1.8"/>
              <path d="M13.5 13.5L17 17" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
            </svg>
            <input
              type="search"
              class="search-input"
              [value]="buscaCliente()"
              (input)="buscaCliente.set($any($event.target).value)"
              placeholder="Buscar por nome…"
              autocomplete="off"
            >
            @if (buscaCliente()) {
              <button class="search-clear" (click)="buscaCliente.set('')">
                <svg viewBox="0 0 20 20" fill="none" width="12" height="12">
                  <path d="M5 5l10 10M15 5L5 15" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
                </svg>
              </button>
            }
          </div>

          @if (carregandoClientes()) {
            <div class="skeletons">
              @for (i of [1,2,3,4]; track i) { <div class="skeleton"></div> }
            </div>
          } @else if (clientesFiltrados().length === 0) {
            <div class="empty">
              <p class="ei">&#128101;</p>
              <p class="em">Nenhum cliente encontrado.</p>
            </div>
          } @else {
            <ul class="list" role="list">
              @for (c of clientesFiltrados(); track c.id) {
                <li class="card"
                    [class.selected]="clienteSelecionado()?.id === c.id"
                    (click)="selecionarCliente(c)">
                  <div class="avatar" [style.background]="cor(c.nome)">{{ iniciais(c.nome) }}</div>
                  <div class="info">
                    <span class="nome">{{ c.nome }}</span>
                    @if (c.telefone) { <span class="meta">{{ c.telefone }}</span> }
                  </div>
                  @if (clienteSelecionado()?.id === c.id) {
                    <svg class="check" viewBox="0 0 24 24" fill="none" width="22" height="22">
                      <circle cx="12" cy="12" r="10" fill="#2563eb"/>
                      <path d="M8 12l3 3 5-5" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                    </svg>
                  }
                </li>
              }
            </ul>
          }
        </div>

        <div class="footer">
          <button class="btn-primary" [disabled]="!clienteSelecionado()"
                  (click)="irParaProdutos()">
            Próximo
            <svg viewBox="0 0 24 24" fill="none" width="18" height="18">
              <path d="M9 18l6-6-6-6" stroke="white" stroke-width="2.2" stroke-linecap="round"/>
            </svg>
          </button>
        </div>
      }

      <!-- ════════════════════════════════════
           PASSO 2 — ADICIONAR PRODUTOS
      ════════════════════════════════════ -->
      @if (step() === 2) {
        <div class="step-content" [class.has-cart]="itens().length > 0">
          <p class="step-title">Adicionar produtos</p>
          <p class="step-sub">Para: <b>{{ clienteSelecionado()?.nome }}</b></p>

          <div class="search-wrap">
            <svg class="search-icon" viewBox="0 0 20 20" fill="none">
              <circle cx="9" cy="9" r="6" stroke="currentColor" stroke-width="1.8"/>
              <path d="M13.5 13.5L17 17" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
            </svg>
            <input
              type="search"
              class="search-input"
              [value]="buscaProduto()"
              (input)="buscaProduto.set($any($event.target).value)"
              placeholder="Buscar produto…"
              autocomplete="off"
            >
            @if (buscaProduto()) {
              <button class="search-clear" (click)="buscaProduto.set('')">
                <svg viewBox="0 0 20 20" fill="none" width="12" height="12">
                  <path d="M5 5l10 10M15 5L5 15" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
                </svg>
              </button>
            }
          </div>

          @if (carregandoProdutos()) {
            <div class="skeletons">
              @for (i of [1,2,3,4,5]; track i) { <div class="skeleton"></div> }
            </div>
          } @else if (erroProdutos()) {
            <div class="empty">
              <p class="ei">&#9888;&#65039;</p>
              <p class="em">{{ erroProdutos() }}</p>
              <button class="btn-link" (click)="tentarNovamenteProdutos()">Tentar novamente</button>
            </div>
          } @else if (produtos().length === 0) {
            <div class="empty">
              <p class="ei">&#128230;</p>
              <p class="em">Nenhum produto cadastrado.</p>
            </div>
          } @else if (produtosFiltrados().length === 0) {
            <div class="empty">
              <p class="ei">&#128269;</p>
              <p class="em">Nenhum produto encontrado.</p>
              <button class="btn-link" (click)="buscaProduto.set('')">Limpar busca</button>
            </div>
          } @else {
            <ul class="list prod-list" role="list">
              @for (p of produtosFiltrados(); track p.id) {
                <li class="prod-card" [class.in-cart]="qtdItem(p.id) > 0">
                  <div class="prod-info">
                    <span class="nome">{{ p.nome }}</span>
                    <span class="preco">{{ fmt(p.preco) }}</span>
                  </div>
                  @if (qtdItem(p.id) > 0) {
                    <div class="qty-ctrl">
                      <button class="qty-btn" (click)="ajustarQtd(p.id, -1)">
                        <svg viewBox="0 0 24 24" fill="none" width="16" height="16">
                          <path d="M5 12h14" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>
                        </svg>
                      </button>
                      <span class="qty-val">{{ qtdItem(p.id) }}</span>
                      <button class="qty-btn" (click)="ajustarQtd(p.id, 1)">
                        <svg viewBox="0 0 24 24" fill="none" width="16" height="16">
                          <path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>
                        </svg>
                      </button>
                    </div>
                  } @else {
                    <button class="add-btn" (click)="adicionarProduto(p)">
                      <svg viewBox="0 0 24 24" fill="none" width="20" height="20">
                        <path d="M12 5v14M5 12h14" stroke="white" stroke-width="2.2" stroke-linecap="round"/>
                      </svg>
                    </button>
                  }
                </li>
              }
            </ul>
          }
        </div>

        <!-- Cart bar — aparece quando há itens -->
        @if (itens().length > 0) {
          <div class="cart-bar">
            <div class="cart-info">
              <span class="cart-qty">{{ totalQtd() }} item{{ totalQtd() !== 1 ? 's' : '' }}</span>
              <span class="cart-total">{{ fmt(totalValor()) }}</span>
            </div>
            <button class="btn-cart" (click)="step.set(3)">
              Revisar
              <svg viewBox="0 0 24 24" fill="none" width="16" height="16">
                <path d="M9 18l6-6-6-6" stroke="white" stroke-width="2.2" stroke-linecap="round"/>
              </svg>
            </button>
          </div>
        }
      }

      <!-- ════════════════════════════════════
           PASSO 3 — CONFIRMAR E SALVAR
      ════════════════════════════════════ -->
      @if (step() === 3) {
        <div class="step-content">
          <p class="step-title">Confirmar consignação</p>

          <!-- Cliente -->
          <div class="confirm-section">
            <p class="section-label">CLIENTE</p>
            <div class="client-row">
              <div class="avatar" [style.background]="cor(clienteSelecionado()!.nome)">
                {{ iniciais(clienteSelecionado()!.nome) }}
              </div>
              <div>
                <span class="nome">{{ clienteSelecionado()?.nome }}</span>
                @if (clienteSelecionado()?.telefone) {
                  <span class="meta">{{ clienteSelecionado()?.telefone }}</span>
                }
              </div>
            </div>
          </div>

          <!-- Itens -->
          <div class="confirm-section">
            <p class="section-label">PRODUTOS ({{ itens().length }})</p>
            <ul class="summary-list">
              @for (item of itens(); track item.produto_id) {
                <li class="summary-item">
                  <span class="s-nome">{{ item.nome_produto }}</span>
                  <span class="s-qty">{{ item.qtd }}x</span>
                  <span class="s-val">{{ fmt(item.qtd * item.preco_unit) }}</span>
                </li>
              }
              <li class="summary-total">
                <span>Total consignado</span>
                <span>{{ fmt(totalValor()) }}</span>
              </li>
            </ul>
          </div>

          <!-- Observações -->
          <div class="confirm-section">
            <p class="section-label">OBSERVAÇÕES (opcional)</p>
            <textarea
              class="obs-input"
              rows="3"
              placeholder="Ex: entregar na terça, cliente preferencial…"
              [value]="observacoes()"
              (input)="observacoes.set($any($event.target).value)"
            ></textarea>
          </div>
        </div>

        <div class="footer">
          <button class="btn-primary" (click)="salvar()" [disabled]="salvando()">
            @if (salvando()) {
              <span class="spinner"></span> Salvando…
            } @else {
              <svg viewBox="0 0 24 24" fill="none" width="20" height="20">
                <path d="M5 13l4 4L19 7" stroke="white" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
              </svg>
              Salvar Consignação
            }
          </button>
        </div>
      }

    </div>
  `,
  styles: [`
    :host { display: block; background: #f5f7fa; min-height: 100vh; }
    .page { max-width: 600px; margin: 0 auto; }

    /* ── HEADER ── */
    .header {
      display: flex; align-items: center; gap: 8px;
      position: sticky; top: 0; z-index: 10;
      background: #f5f7fa; padding: 18px 16px 10px;
      border-bottom: 1px solid #e5e7eb;
    }
    .back {
      background: none; border: none; padding: 6px; margin-left: -6px;
      cursor: pointer; color: #2563eb; border-radius: 8px; flex-shrink: 0;
    }
    .back:active { background: #eff6ff; }
    .header-text { flex: 1; }
    h1 { font-size: 20px; font-weight: 700; color: #111827; margin: 0; line-height: 1.2; }
    .step-label { font-size: 12px; color: #9ca3af; }

    /* ── STEPPER ── */
    .stepper {
      display: flex; align-items: center; padding: 16px 32px;
    }
    .dot {
      flex-shrink: 0; width: 32px; height: 32px; border-radius: 16px;
      background: #e5e7eb; color: #9ca3af;
      display: flex; align-items: center; justify-content: center;
      font-size: 13px; font-weight: 700;
      transition: background .25s, color .25s;
    }
    .dot.done { background: #2563eb; color: white; }
    .line {
      flex: 1; height: 2px; background: #e5e7eb;
      transition: background .25s;
    }
    .line.done { background: #2563eb; }

    /* ── STEP CONTENT ── */
    .step-content {
      padding: 4px 16px 160px;
    }
    .step-content.has-cart { padding-bottom: 200px; }
    .step-title {
      font-size: 18px; font-weight: 700; color: #111827;
      margin: 4px 0 16px;
    }
    .step-sub {
      font-size: 14px; color: #6b7280; margin: -10px 0 16px;
    }

    /* ── SEARCH ── */
    .search-wrap {
      position: relative; display: flex; align-items: center; margin-bottom: 14px;
    }
    .search-icon {
      position: absolute; left: 14px; width: 18px; height: 18px;
      color: #9ca3af; pointer-events: none;
    }
    .search-input {
      width: 100%; box-sizing: border-box;
      padding: 12px 40px 12px 42px; font-size: 16px;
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

    /* ── SKELETONS ── */
    .skeletons { display: flex; flex-direction: column; gap: 10px; }
    .skeleton {
      height: 66px;
      background: linear-gradient(90deg,#e5e7eb 25%,#f3f4f6 50%,#e5e7eb 75%);
      background-size: 200% 100%; border-radius: 14px;
      animation: shimmer 1.4s ease-in-out infinite;
    }
    @keyframes shimmer { 0%{background-position:200% 0} 100%{background-position:-200% 0} }

    /* ── EMPTY ── */
    .empty { text-align: center; padding: 48px 24px; }
    .ei { font-size: 44px; margin: 0 0 10px; }
    .em { font-size: 15px; color: #374151; margin: 0; }
    .btn-link {
      background: none; border: none; color: #2563eb;
      font-size: 14px; font-weight: 600; cursor: pointer;
      padding: 8px 12px; border-radius: 8px; margin-top: 8px;
    }

    /* ── CLIENT LIST ── */
    .list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 8px; }
    .card {
      display: flex; align-items: center; gap: 12px;
      background: white; border-radius: 14px; padding: 12px 14px;
      box-shadow: 0 1px 4px rgba(0,0,0,.06); cursor: pointer;
      border: 2px solid transparent; transition: border-color .15s, transform .1s;
    }
    .card:active { transform: scale(0.98); }
    .card.selected { border-color: #2563eb; background: #eff6ff; }

    /* ── AVATAR ── */
    .avatar {
      flex-shrink: 0; width: 40px; height: 40px; border-radius: 20px;
      display: flex; align-items: center; justify-content: center;
      color: white; font-size: 14px; font-weight: 700;
    }
    .info { flex: 1; min-width: 0; }
    .nome { display: block; font-size: 15px; font-weight: 600; color: #111827; }
    .meta { display: block; font-size: 13px; color: #6b7280; margin-top: 2px; }
    .check { flex-shrink: 0; }

    /* ── PRODUCT LIST ── */
    .prod-list { gap: 8px; }
    .prod-card {
      display: flex; align-items: center; justify-content: space-between; gap: 12px;
      background: white; border-radius: 14px; padding: 14px;
      box-shadow: 0 1px 4px rgba(0,0,0,.06);
      border: 2px solid transparent; transition: border-color .15s;
    }
    .prod-card.in-cart { border-color: #bfdbfe; background: #f8faff; }
    .prod-info { flex: 1; min-width: 0; }
    .preco { display: block; font-size: 13px; color: #2563eb; font-weight: 600; margin-top: 2px; }

    /* ── ADD BUTTON ── */
    .add-btn {
      flex-shrink: 0; width: 36px; height: 36px; border-radius: 18px;
      background: #2563eb; border: none; cursor: pointer;
      display: flex; align-items: center; justify-content: center;
      transition: background .15s, transform .1s;
    }
    .add-btn:active { background: #1d4ed8; transform: scale(0.92); }

    /* ── QTY CONTROLS ── */
    .qty-ctrl {
      display: flex; align-items: center; gap: 2px;
      background: #eff6ff; border-radius: 10px; padding: 2px;
    }
    .qty-btn {
      width: 34px; height: 34px; border-radius: 8px;
      background: white; border: none; cursor: pointer;
      display: flex; align-items: center; justify-content: center;
      color: #2563eb; box-shadow: 0 1px 3px rgba(0,0,0,.08);
      transition: background .1s;
    }
    .qty-btn:active { background: #dbeafe; }
    .qty-val {
      min-width: 32px; text-align: center;
      font-size: 16px; font-weight: 700; color: #1e40af;
    }

    /* ── CART BAR ── */
    .cart-bar {
      position: fixed; bottom: 60px; left: 50%; transform: translateX(-50%);
      width: 100%; max-width: 600px; box-sizing: border-box;
      padding: 14px 16px; background: white;
      box-shadow: 0 -2px 16px rgba(0,0,0,.1);
      display: flex; align-items: center; justify-content: space-between; gap: 16px;
      z-index: 40;
    }
    .cart-info { display: flex; flex-direction: column; gap: 2px; }
    .cart-qty { font-size: 13px; color: #6b7280; }
    .cart-total { font-size: 18px; font-weight: 700; color: #111827; }
    .btn-cart {
      display: flex; align-items: center; gap: 6px;
      background: #2563eb; color: white; border: none;
      padding: 13px 22px; border-radius: 12px;
      font-size: 15px; font-weight: 600; cursor: pointer;
      white-space: nowrap; transition: background .15s;
    }
    .btn-cart:active { background: #1d4ed8; }

    /* ── CONFIRM STEP ── */
    .confirm-section {
      background: white; border-radius: 14px; padding: 14px 16px;
      box-shadow: 0 1px 4px rgba(0,0,0,.06); margin-bottom: 12px;
    }
    .section-label {
      font-size: 11px; font-weight: 700; color: #9ca3af;
      text-transform: uppercase; letter-spacing: .6px;
      margin: 0 0 12px;
    }
    .client-row { display: flex; align-items: center; gap: 12px; }

    /* Summary list */
    .summary-list { list-style: none; margin: 0; padding: 0; }
    .summary-item {
      display: flex; align-items: center; padding: 8px 0;
      border-bottom: 1px solid #f3f4f6; gap: 8px;
    }
    .s-nome { flex: 1; font-size: 14px; color: #374151; }
    .s-qty  { font-size: 13px; color: #9ca3af; min-width: 28px; text-align: right; }
    .s-val  { font-size: 14px; font-weight: 600; color: #111827; min-width: 80px; text-align: right; }
    .summary-total {
      display: flex; justify-content: space-between; align-items: center;
      padding: 12px 0 0; font-size: 16px; font-weight: 700; color: #111827;
    }

    /* Obs textarea */
    .obs-input {
      width: 100%; box-sizing: border-box; resize: vertical;
      font-size: 15px; color: #374151; border: none;
      outline: none; background: transparent; padding: 0;
    }

    /* ── FOOTER (sticky) ── */
    .footer {
      position: fixed; bottom: 60px; left: 50%; transform: translateX(-50%);
      width: 100%; max-width: 600px; box-sizing: border-box;
      padding: 14px 16px; background: #f5f7fa;
      border-top: 1px solid #e5e7eb; z-index: 40;
    }
    .btn-primary {
      width: 100%; padding: 17px; border-radius: 14px;
      font-size: 16px; font-weight: 600; cursor: pointer; border: none;
      background: #2563eb; color: white;
      box-shadow: 0 4px 12px rgba(37,99,235,.3);
      display: flex; align-items: center; justify-content: center; gap: 8px;
      transition: background .15s, transform .1s;
    }
    .btn-primary:active:not(:disabled) { background: #1d4ed8; transform: scale(0.98); }
    .btn-primary:disabled { opacity: .55; cursor: not-allowed; }

    /* Spinner */
    .spinner {
      width: 18px; height: 18px; border-radius: 50%;
      border: 2px solid rgba(255,255,255,.4);
      border-top-color: white;
      animation: spin .7s linear infinite; flex-shrink: 0;
    }
    @keyframes spin { to { transform: rotate(360deg); } }
  `]
})
export class ConsignacaoNovaComponent implements OnInit {
  private clientesSvc     = inject(ClientesService);
  private consignacoesSvc = inject(ConsignacoesService);
  private router          = inject(Router);

  // ── Step ─────────────────────────────────────
  step = signal<Step>(1);

  // ── Data ─────────────────────────────────────
  clientes  = signal<Cliente[]>([]);
  produtos  = signal<Produto[]>([]);

  // ── Selection ────────────────────────────────
  clienteSelecionado = signal<Cliente | null>(null);
  itens              = signal<ItemRascunho[]>([]);
  observacoes        = signal('');

  // ── Search ───────────────────────────────────
  buscaCliente = signal('');
  buscaProduto = signal('');

  // ── Loading ──────────────────────────────────
  carregandoClientes = signal(true);
  carregandoProdutos = signal(false);  erroProdutos       = signal<string | null>(null);  salvando           = signal(false);

  // ── Computed ─────────────────────────────────
  clientesFiltrados = computed(() => {
    const q = this.buscaCliente().toLowerCase().trim();
    return q
      ? this.clientes().filter(c => c.nome.toLowerCase().includes(q))
      : this.clientes();
  });

  produtosFiltrados = computed(() => {
    const q = this.buscaProduto().toLowerCase().trim();
    return q
      ? this.produtos().filter(p => p.nome.toLowerCase().includes(q))
      : this.produtos();
  });

  totalQtd  = computed(() => this.itens().reduce((s, i) => s + i.qtd, 0));
  totalValor = computed(() => this.itens().reduce((s, i) => s + i.qtd * i.preco_unit, 0));

  // ── Lifecycle ────────────────────────────────
  ngOnInit() { this.carregarClientes(); }

  private async carregarClientes() {
    try {
      this.clientes.set(await this.clientesSvc.getClientes());
    } catch {
      /* lista vazia — usuário verá o empty state */
    } finally {
      this.carregandoClientes.set(false);
    }
  }

  private async carregarProdutos() {
    if (this.produtos().length > 0) return;
    this.erroProdutos.set(null);
    this.carregandoProdutos.set(true);
    try {
      const lista = await this.consignacoesSvc.getProdutos();
      this.produtos.set(lista);
    } catch (err: any) {
      console.error('[ConsignacaoNova] Erro ao carregar produtos:', err);
      this.erroProdutos.set(err?.message ?? 'Erro ao carregar produtos.');
    } finally {
      this.carregandoProdutos.set(false);
    }
  }

  // ── Step navigation ──────────────────────────
  voltar() {
    const s = this.step();
    if (s > 1) this.step.set((s - 1) as Step);
    else       this.router.navigate(['/consignacoes']);
  }

  irParaProdutos() {
    this.carregandoProdutos.set(true);
    this.step.set(2);
    this.carregarProdutos();
  }

  tentarNovamenteProdutos() {
    this.produtos.set([]);
    this.carregarProdutos();
  }

  // ── Step 1 ───────────────────────────────────
  selecionarCliente(c: Cliente) {
    this.clienteSelecionado.set(c);
  }

  // ── Step 2 ───────────────────────────────────
  adicionarProduto(p: Produto) {
    const atual = this.itens();
    const idx   = atual.findIndex(i => i.produto_id === p.id);
    if (idx >= 0) {
      const copia = [...atual];
      copia[idx] = { ...copia[idx], qtd: copia[idx].qtd + 1 };
      this.itens.set(copia);
    } else {
      this.itens.set([...atual, {
        produto_id:   p.id,
        nome_produto: p.nome,
        preco_unit:   p.preco,
        qtd:          1,
      }]);
    }
  }

  ajustarQtd(produtoId: string, delta: number) {
    const atual  = this.itens();
    const idx    = atual.findIndex(i => i.produto_id === produtoId);
    if (idx < 0) return;
    const novaQtd = atual[idx].qtd + delta;
    if (novaQtd <= 0) {
      this.itens.set(atual.filter(i => i.produto_id !== produtoId));
    } else {
      const copia = [...atual];
      copia[idx]  = { ...copia[idx], qtd: novaQtd };
      this.itens.set(copia);
    }
  }

  qtdItem(produtoId: string): number {
    return this.itens().find(i => i.produto_id === produtoId)?.qtd ?? 0;
  }

  // ── Step 3 ───────────────────────────────────
  async salvar() {
    const cliente = this.clienteSelecionado();
    if (!cliente?.id || this.itens().length === 0) return;

    this.salvando.set(true);
    try {
      await this.consignacoesSvc.criar(
        cliente.id,
        this.itens(),
        this.observacoes()
      );
      this.router.navigate(['/consignacoes']);
    } catch {
      alert('Erro ao salvar consignação. Tente novamente.');
    } finally {
      this.salvando.set(false);
    }
  }

  // ── Helpers ──────────────────────────────────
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
}
