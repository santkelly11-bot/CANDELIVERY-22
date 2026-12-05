import { Routes } from '@angular/router';

export const CONSIGNACOES_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./consignacoes-list/consignacoes-list.component').then(
        m => m.ConsignacoesListComponent
      ),
  },
  {
    path: 'nova',
    loadComponent: () =>
      import('./consignacao-nova/consignacao-nova.component').then(
        m => m.ConsignacaoNovaComponent
      ),
  },
  {
    path: 'fechar/:id',
    loadComponent: () =>
      import('./consignacao-fechar/consignacao-fechar.component').then(
        m => m.ConsignacaoFecharComponent
      ),
  },
];
