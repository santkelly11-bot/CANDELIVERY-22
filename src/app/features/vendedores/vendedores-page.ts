import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { VendedoresListComponent } from './vendedores-list/vendedores-list.component';
import { VendedoresAuthComponent } from './vendedores-auth/vendedores-auth.component';

@Component({
  selector: 'app-vendedores-page',
  standalone: true,
  imports: [CommonModule, VendedoresListComponent, VendedoresAuthComponent],
  template: `
    <div *ngIf="!emailLogado">
      <app-vendedores-auth (logado)="onLogado($event)"></app-vendedores-auth>
    </div>

    <div *ngIf="emailLogado">
      <p style="text-align:right;padding:8px 16px">Logado como: <b>{{ emailLogado }}</b> | <a (click)="sair()" style="cursor:pointer;color:red">Sair</a></p>
      <app-vendedores-list></app-vendedores-list>
    </div>
  `
})
export class VendedoresPageComponent {
  emailLogado: string | null = localStorage.getItem('vendedor_logado');

  onLogado(email: string) {
    this.emailLogado = email;
  }

  sair() {
    localStorage.removeItem('vendedor_logado');
    this.emailLogado = null;
  }
}