import { Routes } from '@angular/router';

export const CLIENTES_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () => 
      import('./clientes-page/clientes-page.component').then(m => m.ClientesPageComponent)
  },
  {
    path: 'novo',
    loadComponent: () => 
      import('./cliente-form/cliente-form.component').then(m => m.ClienteFormComponent)
  },
  {
    path: 'editar/:id',
    loadComponent: () => 
      import('./cliente-form/cliente-form.component').then(m => m.ClienteFormComponent)
  }
];