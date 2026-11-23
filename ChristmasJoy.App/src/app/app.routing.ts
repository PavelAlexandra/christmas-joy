import { ModuleWithProviders } from '@angular/core';
import { Routes, RouterModule } from '@angular/router';

import { AuthGuardService as AuthGuard } from './services/auth.guard';
import { LoginComponent } from './login/login.component';
import { AdminComponent } from './admin/admin.component';
import { DashboardComponent } from './dashboard/dashboard.component';
import { ProfileComponent } from './profile/profile.component';
import { ImportComponent } from './admin/import/import.component';
import { PeopleComponent } from './people/people.component';

const appRoutes: Routes = [
    { path: '', 
      component: DashboardComponent,
      canActivate: [AuthGuard] 
    },
    { path: 'login', component: LoginComponent },
    {
      path: 'people',
      component: PeopleComponent,
      canActivate: [AuthGuard]
    },
    {
      path: 'profile/:id',
      component: ProfileComponent,
      canActivate: [AuthGuard]
    },
    {
      path: 'admin',
      component: AdminComponent,
      canActivate: [AuthGuard],
      data: {
        expectedRole: 'Admin'
      },
    },
    {
      path: 'import',
      component: ImportComponent,
      canActivate: [AuthGuard],
      data: {
        expectedRole: 'Admin'
      },
    },
    { path: '**', redirectTo: '' }
  ];

export const routing: ModuleWithProviders<RouterModule> = RouterModule.forRoot(appRoutes, {
  // together with NoReuseStrategy: clicking the current link reloads the page component
  onSameUrlNavigation: 'reload',
  scrollPositionRestoration: 'top'
});