import { Routes } from '@angular/router';

export const appRoutes: Routes = [
  {
    path: '',
    loadChildren: () => import('@org/web-features').then((m) => m.WEB_ROUTES),
  },
];
