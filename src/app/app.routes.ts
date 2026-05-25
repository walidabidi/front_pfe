import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { adminGuard } from './core/guards/admin.guard';

export const routes: Routes = [
  { path: 'login', loadComponent: () => import('./features/auth/login.component').then(m => m.LoginComponent) },
  {
    path: '',
    loadComponent: () => import('./shared/components/layout.component').then(m => m.LayoutComponent),
    canActivate: [authGuard],
    children: [
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
      { path: 'dashboard',      loadComponent: () => import('./features/dashboard/dashboard.component').then(m => m.DashboardComponent) },
      { path: 'regularisation', loadComponent: () => import('./features/regularisation/regularisation.component').then(m => m.RegularisationComponent) },
      { path: 'stats',          loadComponent: () => import('./features/stats/stats.component').then(m => m.StatsComponent) },
      { path: 'failed',         loadComponent: () => import('./features/failed/failed.component').then(m => m.FailedComponent) },
      { path: 'helpdesk',       loadComponent: () => import('./features/helpdesk/helpdesk.component').then(m => m.HelpdeskComponent) },
      { path: 'profile',        loadComponent: () => import('./features/profile/profile.component').then(m => m.ProfileComponent) },
      {
        path: 'admin',
        canActivate: [adminGuard],
        children: [
          { path: 'users', loadComponent: () => import('./features/admin/users.component').then(m => m.UsersComponent) },
        ]
      },
    ]
  },
  { path: '**', redirectTo: '' }
];
