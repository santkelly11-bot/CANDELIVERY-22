import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', redirectTo: 'clientes', pathMatch: 'full' },
  {
    path: 'clientes',
    loadChildren: () => import('./features/clientes/clientes.routes').then(m => m.CLIENTES_ROUTES)
  },
  {
    path: 'consignacoes',
    loadChildren: () => import('./features/consignacoes/consignacoes.routes').then(m => m.CONSIGNACOES_ROUTES)
  },
  {
    path: 'vendedores',
    loadChildren: () => import('./features/vendedores/vendedores.routes').then(m => m.VENDEDORES_ROUTES)
  }
];