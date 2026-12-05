import { Routes } from '@angular/router';

export const VENDEDORES_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () => 
      import('./vendedores-page').then(m => m.VendedoresPageComponent)
  },
  {
    path: 'novo',
    loadComponent: () => 
      import('./vendedores-form/vendedores-form.component').then(m => m.VendedoresFormComponent)
  },
  {
    path: 'editar/:id',
    loadComponent: () => 
      import('./vendedores-form/vendedores-form.component').then(m => m.VendedoresFormComponent)
  }
];