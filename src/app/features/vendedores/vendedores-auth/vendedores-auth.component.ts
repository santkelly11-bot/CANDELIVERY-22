import { Component, EventEmitter, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-vendedores-auth',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div style="max-width:400px;margin:40px auto;padding:24px;border:1px solid #ddd;border-radius:12px;background:#fff">
      <h2 style="text-align:center">{{ modo === 'login' ? 'Login do Vendedor' : 'Cadastrar Vendedor' }}</h2>

      <label>E-mail</label>
      <input [(ngModel)]="email" type="email" placeholder="seu@email.com" style="width:100%;padding:10px;margin:8px 0 12px;border:1px solid #ccc;border-radius:8px" />

      <label>Senha</label>
      <input [(ngModel)]="senha" type="password" placeholder="********" style="width:100%;padding:10px;margin:8px 0 12px;border:1px solid #ccc;border-radius:8px" />

      <p *ngIf="erro" style="color:red;text-align:center">{{ erro }}</p>
      <p *ngIf="sucesso" style="color:green;text-align:center">{{ sucesso }}</p>

      <button (click)="modo === 'login' ? fazerLogin() : fazerCadastro()" style="width:100%;padding:12px;background:#000;color:#fff;border:none;border-radius:8px;cursor:pointer">
        {{ modo === 'login' ? 'Entrar' : 'Cadastrar' }}
      </button>

      <p style="text-align:center;margin-top:16px">
        <a (click)="trocarModo()" style="cursor:pointer;color:blue;text-decoration:underline">
          {{ modo === 'login' ? 'Não tenho login, quero me cadastrar' : 'Já tenho login, quero entrar' }}
        </a>
      </p>
    </div>
  `
})
export class VendedoresAuthComponent {
  @Output() logado = new EventEmitter<string>();
  modo: 'login' | 'cadastro' = 'login';
  email = '';
  senha = '';
  erro = '';
  sucesso = '';

  trocarModo() {
    this.modo = this.modo === 'login' ? 'cadastro' : 'login';
    this.erro = '';
    this.sucesso = '';
  }

  getCadastros(): any[] {
    return JSON.parse(localStorage.getItem('vendedores_logins') || '[]');
  }

  fazerCadastro() {
    this.erro = '';
    this.sucesso = '';
    if (!this.email || !this.senha) {
      this.erro = 'Preencha e-mail e senha';
      return;
    }
    const cadastros = this.getCadastros();
    if (cadastros.find((c: any) => c.email === this.email)) {
      this.erro = 'Esse e-mail já está cadastrado!';
      return;
    }
    cadastros.push({ email: this.email, senha: this.senha });
    localStorage.setItem('vendedores_logins', JSON.stringify(cadastros));
    localStorage.setItem('vendedor_logado', this.email);
    this.sucesso = 'Cadastro feito! Entrando...';
    setTimeout(() => this.logado.emit(this.email), 800);
  }

  fazerLogin() {
    this.erro = '';
    this.sucesso = '';
    const cadastros = this.getCadastros();
    const achado = cadastros.find((c: any) => c.email === this.email && c.senha === this.senha);
    if (!achado) {
      this.erro = 'E-mail ou senha incorretos!';
      return;
    }
    localStorage.setItem('vendedor_logado', this.email);
    this.logado.emit(this.email);
  }
}