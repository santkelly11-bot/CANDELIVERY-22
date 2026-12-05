import { Component } from '@angular/core';
import { ClientesListComponent } from '../clientes-list/clientes-list.component';

@Component({
  selector: 'app-clientes-page',
  standalone: true,
  imports: [ClientesListComponent],
  template: `
    <app-clientes-list></app-clientes-list>
  `,
  styles: [``]
})
export class ClientesPageComponent {}