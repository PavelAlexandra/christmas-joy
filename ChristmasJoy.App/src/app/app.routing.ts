import { ModuleWithProviders, inject } from '@angular/core';
import { CanMatchFn, Routes, RouterModule } from '@angular/router';

import { AuthGuardService as AuthGuard } from './services/auth.guard';
import { LoginComponent } from './login/login.component';
import { AdminComponent } from './admin/admin.component';
import { DashboardComponent } from './dashboard/dashboard.component';
import { ProfileComponent } from './profile/profile.component';
import { ImportComponent } from './admin/import/import.component';
import { PeopleComponent } from './people/people.component';
import { SigninComponent } from './signin/signin.component';
import { AuthService } from './services/auth.service';

/** "/" shows the dashboard when signed in, the Sign in with Microsoft screen otherwise. */
const signedIn: CanMatchFn = () => inject(AuthService).isLoggedIn();

const appRoutes: Routes = [
    {
      path: '',
      pathMatch: 'full',
      component: DashboardComponent,
      canMatch: [signedIn],
      canActivate: [AuthGuard]
    },
    { path: '', pathMatch: 'full', component: SigninComponent },
    // password login (kept as before)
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