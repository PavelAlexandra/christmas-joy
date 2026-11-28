import { NgModule, inject, provideAppInitializer, provideZoneChangeDetection } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { FormsModule } from '@angular/forms';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { RouteReuseStrategy } from '@angular/router';

import { routing } from './app.routing';

import { AppComponent } from './app.component';
import { LoginComponent } from './login/login.component';
import { AdminComponent } from './admin/admin.component';
import { DashboardComponent } from './dashboard/dashboard.component';
import { ImportComponent } from './admin/import/import.component';
import { ProfileComponent } from './profile/profile.component';
import { FeedbackComponent } from './components/feedback.component';
import { CountdownComponent } from './components/countdown.component';
import { TimeAgoPipe } from './components/time-ago.pipe';
import { HeroComponent } from './components/hero.component';
import { PeopleComponent } from './people/people.component';
import { SigninComponent } from './signin/signin.component';
import { MicrosoftAuthService } from './services/microsoft-auth.service';

import { AuthGuardService as AuthGuard } from './services/auth.guard';
import { authInterceptor } from './services/auth.interceptor';
import { NoReuseStrategy } from './services/no-reuse.strategy';
import { AuthService } from './services/auth.service';
import { ConfigService } from './services/config.service';
import { UsersService } from './services/users.service';
import { WishlistService } from './services/wishlist.service';
import { CommentsService } from './services/comments.service';

@NgModule({
  declarations: [
    AppComponent,
    AdminComponent,
    LoginComponent,
    DashboardComponent,
    ImportComponent,
    ProfileComponent,
    FeedbackComponent,
    CountdownComponent,
    HeroComponent,
    PeopleComponent,
    SigninComponent,
    TimeAgoPipe
  ],
  imports: [
    BrowserModule,
    FormsModule,
    routing
  ],
  providers: [
    provideZoneChangeDetection(),
    // finish a "Sign in with Microsoft" redirect before the first navigation
    provideAppInitializer(() => inject(MicrosoftAuthService).handleRedirect()),
    provideHttpClient(withInterceptors([authInterceptor])),
    { provide: RouteReuseStrategy, useClass: NoReuseStrategy },
    AuthGuard,
    ConfigService,
    AuthService,
    UsersService,
    WishlistService,
    CommentsService
  ],
  bootstrap: [AppComponent]
})
export class AppModule { }
