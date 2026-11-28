import { Component, HostListener, OnDestroy, OnInit } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { Subscription, filter } from 'rxjs';

import { AuthService } from './services/auth.service';
import { LayoutService } from './services/layout.service';

@Component({
  standalone: false,
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.css']
})
export class AppComponent implements OnInit, OnDestroy {
  isLoggedIn = false;
  isAdmin = false;
  isSecretSanta = false;
  userId: number;
  isAdminMenuOpen = false;

  private subscriptions = new Subscription();

  constructor(private authService: AuthService,
              private router: Router,
              public layout: LayoutService) { }

  ngOnInit() {
    this.subscriptions.add(
      this.authService.authNavStatus$.subscribe(status => this.isLoggedIn = status));

    this.subscriptions.add(
      this.authService.authCurrentUser$.subscribe(user => {
        if (user) {
          this.isAdmin = user.IsAdmin;
          this.isSecretSanta = user.IsSecretSanta;
          this.userId = user.Id;
        }
      }));

    this.subscriptions.add(
      this.router.events
        .pipe(filter(e => e instanceof NavigationEnd))
        .subscribe(() => {
          this.layout.closeMenu();
          if (this.router.url.startsWith('/admin') || this.router.url.startsWith('/import')) {
            this.isAdminMenuOpen = true;
          }
        }));
  }

  @HostListener('document:keydown.escape')
  onEscape() {
    this.layout.closeMenu();
  }

  toggleAdminMenu() {
    this.isAdminMenuOpen = !this.isAdminMenuOpen;
  }

  isProfileActive(): boolean {
    return this.router.url.split(/[?#]/)[0] === `/profile/${this.userId}`;
  }

  ngOnDestroy() {
    this.subscriptions.unsubscribe();
  }
}
