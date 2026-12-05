import { Component, inject, OnInit, signal, computed } from '@angular/core';
import { Router, ActivatedRoute, RouterLink } from '@angular/router';
import { ConsignacoesService } from '../consignacoes.service';
import { Consignacao, ItemContagem, ItemRascunho } from '../../../shared/models/consignacao.model';

type Step = 1 | 2 | 3 | 4;

@Component({
  selector: 'app-consignacao-fechar',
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
          <h1>Fechar Consignação</h1>
          <span class="step-label">Passo {{ step() }} de 4</span>
        </div>
      </header>

      <!-- ══ STEPPER ══ -->
      <div class="stepper">
        <div class="dot" [class.done]="step() >= 1">1</div>
        <div class="line" [class.done]="step() >= 2"></div>
        <div class="dot" [class.done]="step() >= 2">2</div>
        <div class="line" [class.done]="step() >= 3"></div>
        <div class="dot" [class.done]="step() >= 3">3</div>
        <div class="line" [class.done]="step() >= 4"></div>
        <div class="dot" [class.done]="step() >= 4">4</div>
      </div>

      <!-- Loading -->
      @if (carregando()) {
        <div class="skeletons">
          @for (i of [1,2,3]; track i) { <div class="skeleton"></div> }
        </div>
      }

      <!-- ════════════════════════════════════
           PASSO 1 — CONTAGEM DE RETORNO
      ════════════════════════════════════ -->
      @if (!carregando() && step() === 1) {
        <div class="step-content">
          <p class="step-title">Contagem de Retorno</p>
          <p class="step-sub">Quantos itens voltaram de <b>{{ clienteNome() }}</b>?</p>

          <ul class="count-list">
            @for (item of contagens(); track item.item_id; let idx = $index) {
              <li class="count-card">
                <div class="count-top">
                  <span class="cnt-nome">{{ item.nome_produto }}</span>
                  <span class="saiu-tag">Saiu {{ item.qtd_saida }}</span>
                </div>
                <div class="count-middle">
                  <div class="count-ctrl">
                    <span class="ctrl-label">Voltou</span>
                    <div class="qty-ctrl">
                      <button class="qty-btn" (click)="ajustar(idx, -1)">
                        <svg viewBox="0 0 24 24" fill="none" width="14" height="14">
                          <path d="M5 12h14" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>
                        </svg>
                      </button>
                      <span class="qty-val">{{ item.qtd_retorno }}</span>
                      <button class="qty-btn" (click)="ajustar(idx, 1)">
                        <svg viewBox="0 0 24 24" fill="none" width="14" height="14">
                          <path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>
                        </svg>
                      </button>
                    </div>
                  </div>
                  <div class="vendido-box" [class.zero]="item.qtd_saida - item.qtd_retorno === 0">
                    <span class="v-label">Vendido</span>
                    <span class="v-val">{{ item.qtd_saida - item.qtd_retorno }}</span>
                    <span class="v-money">{{ fmt((item.qtd_saida - item.qtd_retorno) * item.preco_unit) }}</span>
                  </div>
                </div>
                <div class="prog-track">
                  <div class="prog-bar"
                       [style.width.%]="item.qtd_saida > 0 ? (item.qtd_saida - item.qtd_retorno) / item.qtd_saida * 100 : 0">
                  </div>
                </div>
              </li>
            }
          </ul>
        </div>

        <div class="footer">
          <button class="btn-primary" (click)="irParaApuracao()">
            Ver Apuração
            <svg viewBox="0 0 24 24" fill="none" width="18" height="18">
              <path d="M9 18l6-6-6-6" stroke="white" stroke-width="2.2" stroke-linecap="round"/>
            </svg>
          </button>
        </div>
      }

      <!-- ════════════════════════════════════
           PASSO 2 — APURAÇÃO AUTOMÁTICA
      ════════════════════════════════════ -->
      @if (!carregando() && step() === 2) {
        <div class="step-content">
          <p class="step-title">Apuração de Vendas</p>

          <div class="apuracao-card">
            <div class="ap-header">
              <span class="ap-col col-nome">Produto</span>
              <span class="ap-col">Saiu</span>
              <span class="ap-col">Voltou</span>
              <span class="ap-col green-col">Vendido</span>
            </div>
            @for (c of contagens(); track c.item_id) {
              <div class="ap-row" [class.has-sale]="c.qtd_saida - c.qtd_retorno > 0">
                <span class="ap-col col-nome">{{ c.nome_produto }}</span>
                <span class="ap-col">{{ c.qtd_saida }}</span>
                <span class="ap-col">{{ c.qtd_retorno }}</span>
                <span class="ap-col green-col">
                  @if (c.qtd_saida - c.qtd_retorno > 0) {
                    <b>{{ c.qtd_saida - c.qtd_retorno }}</b>
                    <small>{{ fmt((c.qtd_saida - c.qtd_retorno) * c.preco_unit) }}</small>
                  } @else {
                    <span class="ap-zero">—</span>
                  }
                </span>
              </div>
            }
            <div class="ap-total">
              <span class="ap-col col-nome">Total vendido</span>
              <span class="ap-col"></span>
              <span class="ap-col"></span>
              <span class="ap-col total-val">{{ totalItensVendidos() }} un · {{ fmt(totalVendido()) }}</span>
            </div>
          </div>

          @if (totalVendido() === 0) {
            <div class="info-box">
              <b>Nenhum item foi vendido</b> nesta consignação.
            </div>
          }
        </div>

        <div class="footer">
          <button class="btn-primary" (click)="step.set(3)">
            Reabastecimento
            <svg viewBox="0 0 24 24" fill="none" width="18" height="18">
              <path d="M9 18l6-6-6-6" stroke="white" stroke-width="2.2" stroke-linecap="round"/>
            </svg>
          </button>
        </div>
      }

      <!-- ════════════════════════════════════
           PASSO 3 — REABASTECIMENTO
      ════════════════════════════════════ -->
      @if (!carregando() && step() === 3) {
        <div class="step-content">
          <p class="step-title">Reabastecimento</p>

          @if (totalItensVendidos() === 0) {
            <div class="empty-restock">
              <p class="ei">&#128230;</p>
              <p class="em">Nenhum item foi vendido.</p>
              <p class="es">Não há itens para reabastecer.</p>
            </div>
          } @else {
            <div class="toggle-card" (click)="reabastecer.set(!reabastecer())">
              <div class="toggle-info">
                <span class="toggle-title">Criar nova consignação</span>
                <span class="toggle-sub">
                  Com os {{ itensAtivosRestock() }} produto{{ itensAtivosRestock() !== 1 ? 's' : '' }} vendidos
                </span>
              </div>
              <div class="toggle-sw" [class.on]="reabastecer()">
                <div class="toggle-knob"></div>
              </div>
            </div>

            @if (reabastecer()) {
              <p class="section-label">AJUSTE AS QUANTIDADES</p>
              <ul class="restock-list">
                @for (item of itensReabastecimento(); track item.produto_id; let idx = $index) {
                  <li class="restock-item" [class.zero-item]="item.qtd === 0">
                    <div class="rs-info">
                      <span class="rs-nome">{{ item.nome_produto }}</span>
                      <span class="rs-preco">{{ fmt(item.preco_unit) }}</span>
                    </div>
                    <div class="qty-ctrl">
                      <button class="qty-btn" (click)="ajustarRestock(idx, -1)">
                        <svg viewBox="0 0 24 24" fill="none" width="14" height="14">
                          <path d="M5 12h14" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>
                        </svg>
                      </button>
                      <span class="qty-val" [class.zero-val]="item.qtd === 0">{{ item.qtd }}</span>
                      <button class="qty-btn" (click)="ajustarRestock(idx, 1)">
                        <svg viewBox="0 0 24 24" fill="none" width="14" height="14">
                          <path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>
                        </svg>
                      </button>
                    </div>
                  </li>
                }
              </ul>
            }
          }
        </div>

        <div class="footer">
          <button class="btn-primary" (click)="step.set(4)">
            Ver Resumo Final
            <svg viewBox="0 0 24 24" fill="none" width="18" height="18">
              <path d="M9 18l6-6-6-6" stroke="white" stroke-width="2.2" stroke-linecap="round"/>
            </svg>
          </button>
        </div>
      }

      <!-- ════════════════════════════════════
           PASSO 4 — RESUMO FINAL
      ════════════════════════════════════ -->
      @if (!carregando() && step() === 4) {
        <div class="step-content">
          <p class="step-title">Resumo Final</p>

          <div class="summary-section">
            <p class="s-label">CLIENTE</p>
            <p class="s-val">{{ clienteNome() }}</p>
          </div>

          <div class="summary-section">
            <p class="s-label">VENDAS</p>
            @for (c of contagensVendidas(); track c.item_id) {
              <div class="s-row">
                <span>{{ c.nome_produto }}</span>
                <span>{{ c.qtd_saida - c.qtd_retorno }}x · {{ fmt((c.qtd_saida - c.qtd_retorno) * c.preco_unit) }}</span>
              </div>
            }
            @if (contagensVendidas().length === 0) {
              <p class="s-empty">Nenhum item vendido.</p>
            }
            <div class="s-total">
              <span>Total</span>
              <span>{{ fmt(totalVendido()) }}</span>
            </div>
          </div>

          @if (reabastecer() && itensAtivosRestock() > 0) {
            <div class="summary-section restock-section">
              <p class="s-label">NOVA CONSIGNAÇÃO</p>
              <p class="s-val">
                Será criada com {{ itensAtivosRestock() }} produto{{ itensAtivosRestock() !== 1 ? 's' : '' }}
                ({{ fmt(totalRestock()) }})
              </p>
            </div>
          }

          <div class="summary-section">
            <p class="s-label">NOVO STATUS</p>
            <span class="status-badge">Fechada</span>
          </div>
        </div>

        <div class="footer">
          <button class="btn-green" (click)="salvar()" [disabled]="salvando()">
            @if (salvando()) {
              <span class="spinner"></span> Salvando…
            } @else {
              <svg viewBox="0 0 24 24" fill="none" width="20" height="20">
                <path d="M5 13l4 4L19 7" stroke="white" stroke-width="2.2"
                      stroke-linecap="round" stroke-linejoin="round"/>
              </svg>
              Confirmar Fechamento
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
      cursor: pointer; color: #059669; border-radius: 8px; flex-shrink: 0;
    }
    .back:active { background: #f0fdf4; }
    .header-text { flex: 1; }
    h1 { font-size: 20px; font-weight: 700; color: #111827; margin: 0; line-height: 1.2; }
    .step-label { font-size: 12px; color: #9ca3af; }

    /* ── STEPPER ── */
    .stepper { display: flex; align-items: center; padding: 16px 32px; }
    .dot {
      flex-shrink: 0; width: 32px; height: 32px; border-radius: 16px;
      background: #e5e7eb; color: #9ca3af;
      display: flex; align-items: center; justify-content: center;
      font-size: 13px; font-weight: 700; transition: background .25s, color .25s;
    }
    .dot.done { background: #059669; color: white; }
    .line { flex: 1; height: 2px; background: #e5e7eb; transition: background .25s; }
    .line.done { background: #059669; }

    /* ── SKELETONS ── */
    .skeletons { display: flex; flex-direction: column; gap: 10px; padding: 16px; }
    .skeleton {
      height: 100px;
      background: linear-gradient(90deg,#e5e7eb 25%,#f3f4f6 50%,#e5e7eb 75%);
      background-size: 200% 100%; border-radius: 14px;
      animation: shimmer 1.4s ease-in-out infinite;
    }
    @keyframes shimmer { 0%{background-position:200% 0} 100%{background-position:-200% 0} }

    /* ── STEP CONTENT ── */
    .step-content { padding: 4px 16px 180px; }
    .step-title { font-size: 18px; font-weight: 700; color: #111827; margin: 8px 0 4px; }
    .step-sub { font-size: 14px; color: #6b7280; margin: 0 0 16px; }

    /* ── CONTAGEM (Step 1) ── */
    .count-list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 10px; }
    .count-card {
      background: white; border-radius: 14px; padding: 14px;
      box-shadow: 0 1px 4px rgba(0,0,0,.06);
    }
    .count-top { display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; }
    .cnt-nome { font-size: 15px; font-weight: 600; color: #111827; }
    .saiu-tag {
      font-size: 12px; font-weight: 600; color: #6b7280;
      background: #f3f4f6; padding: 3px 10px; border-radius: 20px;
    }
    .count-middle { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
    .count-ctrl { display: flex; flex-direction: column; gap: 6px; }
    .ctrl-label { font-size: 11px; font-weight: 700; color: #9ca3af; text-transform: uppercase; letter-spacing: .5px; }

    /* qty controls */
    .qty-ctrl {
      display: flex; align-items: center; gap: 2px;
      background: #f3f4f6; border-radius: 10px; padding: 3px;
    }
    .qty-btn {
      width: 34px; height: 34px; border-radius: 8px;
      background: white; border: none; cursor: pointer;
      display: flex; align-items: center; justify-content: center;
      color: #374151; box-shadow: 0 1px 3px rgba(0,0,0,.08);
      transition: background .1s;
    }
    .qty-btn:active { background: #d1fae5; }
    .qty-val { min-width: 32px; text-align: center; font-size: 16px; font-weight: 700; color: #111827; }
    .qty-val.zero-val { color: #9ca3af; }

    /* vendido box */
    .vendido-box { flex: 1; text-align: right; display: flex; flex-direction: column; gap: 2px; }
    .v-label { font-size: 11px; font-weight: 700; color: #059669; text-transform: uppercase; letter-spacing: .5px; }
    .v-val { font-size: 28px; font-weight: 800; color: #059669; line-height: 1; }
    .v-money { font-size: 13px; color: #059669; font-weight: 600; }
    .vendido-box.zero .v-label,
    .vendido-box.zero .v-val,
    .vendido-box.zero .v-money { color: #d1d5db; }

    /* progress bar */
    .prog-track { margin-top: 12px; height: 5px; background: #f3f4f6; border-radius: 3px; }
    .prog-bar { height: 100%; background: #059669; border-radius: 3px; transition: width .3s; }

    /* ── APURAÇÃO (Step 2) ── */
    .apuracao-card {
      background: white; border-radius: 14px; overflow: hidden;
      box-shadow: 0 1px 4px rgba(0,0,0,.06); margin-top: 8px;
    }
    .ap-header { display: flex; padding: 10px 14px; background: #f9fafb; border-bottom: 1px solid #f3f4f6; }
    .ap-col { flex: 1; font-size: 11px; font-weight: 700; color: #9ca3af; text-transform: uppercase; letter-spacing: .5px; }
    .ap-col.col-nome { flex: 2.5; }
    .ap-col.green-col { color: #059669; }
    .ap-row {
      display: flex; align-items: center; padding: 12px 14px;
      border-bottom: 1px solid #f9fafb; font-size: 14px; color: #374151;
    }
    .ap-row .ap-col { flex: 1; }
    .ap-row .col-nome { flex: 2.5; font-weight: 500; color: #111827; }
    .ap-row.has-sale { background: #f0fdf4; }
    .ap-row .green-col { display: flex; flex-direction: column; }
    .ap-row .green-col b { color: #059669; font-size: 15px; }
    .ap-row .green-col small { color: #059669; font-size: 12px; }
    .ap-zero { color: #d1d5db; }
    .ap-total {
      display: flex; padding: 12px 14px; background: #f0fdf4;
      font-size: 14px; font-weight: 700; color: #111827; border-top: 2px solid #bbf7d0;
    }
    .ap-total .ap-col { flex: 1; }
    .ap-total .col-nome { flex: 2.5; }
    .total-val { color: #059669; font-size: 15px; }
    .info-box {
      margin-top: 12px; padding: 12px 16px; background: #fffbeb;
      border-radius: 10px; font-size: 14px; color: #92400e;
      border: 1px solid #fde68a;
    }

    /* ── REABASTECIMENTO (Step 3) ── */
    .empty-restock { text-align: center; padding: 40px 24px; }
    .ei { font-size: 44px; margin: 0 0 10px; }
    .em { font-size: 15px; color: #374151; margin: 0; font-weight: 600; }
    .es { font-size: 14px; color: #9ca3af; margin: 6px 0 0; }

    .toggle-card {
      background: white; border-radius: 14px; padding: 16px;
      box-shadow: 0 1px 4px rgba(0,0,0,.06);
      display: flex; align-items: center; justify-content: space-between; gap: 12px;
      cursor: pointer; margin-top: 8px; margin-bottom: 16px; user-select: none;
    }
    .toggle-info { flex: 1; }
    .toggle-title { display: block; font-size: 15px; font-weight: 600; color: #111827; }
    .toggle-sub { display: block; font-size: 13px; color: #6b7280; margin-top: 3px; }
    .toggle-sw {
      flex-shrink: 0; width: 48px; height: 28px; border-radius: 14px;
      background: #d1d5db; position: relative; transition: background .2s;
    }
    .toggle-sw.on { background: #059669; }
    .toggle-knob {
      position: absolute; top: 3px; left: 3px;
      width: 22px; height: 22px; border-radius: 11px;
      background: white; box-shadow: 0 1px 3px rgba(0,0,0,.2);
      transition: left .2s;
    }
    .toggle-sw.on .toggle-knob { left: 23px; }

    .section-label {
      font-size: 11px; font-weight: 700; color: #9ca3af;
      text-transform: uppercase; letter-spacing: .6px; margin: 0 0 10px;
    }
    .restock-list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 8px; }
    .restock-item {
      background: white; border-radius: 12px; padding: 12px 14px;
      box-shadow: 0 1px 4px rgba(0,0,0,.06);
      display: flex; align-items: center; justify-content: space-between; gap: 12px;
      transition: opacity .2s;
    }
    .restock-item.zero-item { opacity: .5; }
    .rs-info { flex: 1; min-width: 0; }
    .rs-nome { display: block; font-size: 14px; font-weight: 600; color: #111827; }
    .rs-preco { display: block; font-size: 12px; color: #6b7280; margin-top: 2px; }

    /* ── RESUMO FINAL (Step 4) ── */
    .summary-section {
      background: white; border-radius: 14px; padding: 14px 16px;
      box-shadow: 0 1px 4px rgba(0,0,0,.06); margin-bottom: 10px; margin-top: 8px;
    }
    .s-label {
      font-size: 11px; font-weight: 700; color: #9ca3af;
      text-transform: uppercase; letter-spacing: .6px; margin: 0 0 10px;
    }
    .s-val { font-size: 15px; font-weight: 600; color: #111827; margin: 0; }
    .s-empty { font-size: 14px; color: #9ca3af; margin: 0; }
    .s-row {
      display: flex; justify-content: space-between; align-items: center;
      padding: 7px 0; border-bottom: 1px solid #f3f4f6;
      font-size: 14px; color: #374151;
    }
    .s-total {
      display: flex; justify-content: space-between; align-items: center;
      padding-top: 10px; font-size: 16px; font-weight: 700; color: #059669;
    }
    .restock-section { border-left: 3px solid #059669; }
    .restock-section .s-val { color: #059669; }
    .status-badge {
      display: inline-block; padding: 4px 14px; border-radius: 20px;
      background: #f3f4f6; color: #6b7280; font-size: 13px; font-weight: 700;
    }

    /* ── FOOTER ── */
    .footer {
      position: fixed; bottom: 60px; left: 50%; transform: translateX(-50%);
      width: 100%; max-width: 600px; box-sizing: border-box;
      padding: 14px 16px; background: #f5f7fa;
      border-top: 1px solid #e5e7eb; z-index: 40;
    }
    .btn-primary, .btn-green {
      width: 100%; padding: 17px; border-radius: 14px;
      font-size: 16px; font-weight: 600; cursor: pointer; border: none;
      display: flex; align-items: center; justify-content: center; gap: 8px;
      transition: background .15s, transform .1s;
    }
    .btn-primary { background: #2563eb; color: white; box-shadow: 0 4px 12px rgba(37,99,235,.3); }
    .btn-primary:active { background: #1d4ed8; transform: scale(0.98); }
    .btn-green { background: #059669; color: white; box-shadow: 0 4px 12px rgba(5,150,105,.3); }
    .btn-green:active:not(:disabled) { background: #047857; transform: scale(0.98); }
    .btn-green:disabled { opacity: .55; cursor: not-allowed; }

    .spinner {
      width: 18px; height: 18px; border-radius: 50%;
      border: 2px solid rgba(255,255,255,.4); border-top-color: white;
      animation: spin .7s linear infinite; flex-shrink: 0;
    }
    @keyframes spin { to { transform: rotate(360deg); } }
  `]
})
export class ConsignacaoFecharComponent implements OnInit {
  private svc    = inject(ConsignacoesService);
  private router = inject(Router);
  private route  = inject(ActivatedRoute);

  consignacaoId = '';
  step          = signal<Step>(1);
  consignacao   = signal<Consignacao | null>(null);
  carregando    = signal(true);
  salvando      = signal(false);

  contagens            = signal<ItemContagem[]>([]);
  reabastecer          = signal(true);
  itensReabastecimento = signal<ItemRascunho[]>([]);

  totalVendido = computed(() =>
    this.contagens().reduce((s, c) => s + (c.qtd_saida - c.qtd_retorno) * c.preco_unit, 0)
  );

  totalItensVendidos = computed(() =>
    this.contagens().reduce((s, c) => s + (c.qtd_saida - c.qtd_retorno), 0)
  );

  contagensVendidas = computed(() =>
    this.contagens().filter(c => c.qtd_saida - c.qtd_retorno > 0)
  );

  itensAtivosRestock = computed(() =>
    this.itensReabastecimento().filter(i => i.qtd > 0).length
  );

  totalRestock = computed(() =>
    this.itensReabastecimento().reduce((s, i) => s + i.qtd * i.preco_unit, 0)
  );

  ngOnInit() {
    this.consignacaoId = this.route.snapshot.params['id'];
    this.carregar();
  }

  private async carregar() {
    try {
      const c = await this.svc.getById(this.consignacaoId);
      this.consignacao.set(c);
      this.contagens.set((c.consignacao_itens ?? []).map(i => ({
        item_id:     i.id!,
        produto_id:  i.produto_id,
        nome_produto: i.nome_produto,
        preco_unit:  i.preco_unit,
        qtd_saida:   i.qtd_saida,
        qtd_retorno: 0,
      })));
    } catch { /* empty */ }
    finally { this.carregando.set(false); }
  }

  ajustar(idx: number, delta: number) {
    const curr = this.contagens();
    const item = curr[idx];
    const nova = Math.max(0, Math.min(item.qtd_saida, item.qtd_retorno + delta));
    const copia = [...curr];
    copia[idx] = { ...item, qtd_retorno: nova };
    this.contagens.set(copia);
  }

  irParaApuracao() {
    this.itensReabastecimento.set(
      this.contagens()
        .filter(c => c.qtd_saida - c.qtd_retorno > 0)
        .map(c => ({
          produto_id:   c.produto_id,
          nome_produto: c.nome_produto,
          preco_unit:   c.preco_unit,
          qtd:          c.qtd_saida - c.qtd_retorno,
        }))
    );
    this.step.set(2);
  }

  ajustarRestock(idx: number, delta: number) {
    const curr = [...this.itensReabastecimento()];
    curr[idx] = { ...curr[idx], qtd: Math.max(0, curr[idx].qtd + delta) };
    this.itensReabastecimento.set(curr);
  }

  async salvar() {
    this.salvando.set(true);
    try {
      await this.svc.fechar(this.consignacaoId, this.contagens());
      const restockAtivos = this.itensReabastecimento().filter(i => i.qtd > 0);
      if (this.reabastecer() && restockAtivos.length > 0) {
        const clienteId = this.consignacao()?.cliente_id;
        if (clienteId) {
          await this.svc.criar(clienteId, restockAtivos, 'Reabastecimento automático');
        }
      }
      this.router.navigate(['/consignacoes']);
    } catch {
      alert('Erro ao fechar consignação. Tente novamente.');
    } finally {
      this.salvando.set(false);
    }
  }

  voltar() {
    const s = this.step();
    if (s > 1) this.step.set((s - 1) as Step);
    else       this.router.navigate(['/consignacoes']);
  }

  clienteNome(): string {
    const c = this.consignacao();
    if (!c?.clientes) return '—';
    return Array.isArray(c.clientes)
      ? (c.clientes as any)[0]?.nome ?? '—'
      : (c.clientes as any).nome ?? '—';
  }

  fmt(v: number) {
    return v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  }
}
