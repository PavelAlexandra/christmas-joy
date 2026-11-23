import { Component, ElementRef, HostListener, Input, OnInit } from '@angular/core';
import { Router } from '@angular/router';

import { AuthService } from '../services/auth.service';
import { LayoutService } from '../services/layout.service';
import { UsersService } from '../services/users.service';
import { LoggedInUser } from '../models/LoggedInUser';
import { UserStatus } from '../models/UserStatus';
import { statusAvatar } from '../models/status-image';

/**
 * Festive page header: night sky + snowy village, top bar with colleague search and
 * user menu. Page title goes in the default slot, a call-to-action in [heroAction].
 */
@Component({
  standalone: false,
  selector: 'app-hero',
  templateUrl: './hero.component.html',
  styleUrls: ['./hero.component.css']
})
export class HeroComponent implements OnInit {
  @Input() size: 'tall' | 'compact' = 'compact';

  query = '';
  showResults = false;
  userMenuOpen = false;
  people: UserStatus[] = [];
  me: UserStatus | undefined;
  currentUser: LoggedInUser;
  readonly avatar = statusAvatar;

  constructor(private auth: AuthService,
              private usersService: UsersService,
              private router: Router,
              private host: ElementRef<HTMLElement>,
              public layout: LayoutService) { }

  ngOnInit() {
    this.currentUser = this.auth.getCurrentUser();
    this.usersService.getAllUserStatuses().subscribe({
      next: response => {
        this.people = (response && response.data) || [];
        this.me = this.people.find(p => p.id === this.currentUser?.Id);
      },
      error: () => this.people = []
    });
  }

  get displayName(): string {
    return this.me?.userName || this.currentUser?.Email || 'You';
  }

  get results(): UserStatus[] {
    const q = this.query.trim().toLowerCase();
    if (!q) {
      return [];
    }
    return this.people.filter(p => (p.userName || '').toLowerCase().includes(q)).slice(0, 6);
  }

  submitSearch() {
    this.showResults = false;
    this.router.navigate(['/people'], { queryParams: { q: this.query.trim() || null } });
  }

  openProfile(person: UserStatus) {
    this.showResults = false;
    this.query = '';
    this.router.navigate(['/profile', person.id]);
  }

  goToMyProfile() {
    this.userMenuOpen = false;
    this.router.navigate(['/profile', this.currentUser?.Id]);
  }

  logout() {
    this.userMenuOpen = false;
    this.auth.logout();
    this.router.navigate(['/login']);
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent) {
    const target = event.target as Node;
    const search = this.host.nativeElement.querySelector('.search');
    const menu = this.host.nativeElement.querySelector('.user-menu');
    if (search && !search.contains(target)) {
      this.showResults = false;
    }
    if (menu && !menu.contains(target)) {
      this.userMenuOpen = false;
    }
  }

  @HostListener('document:keydown.escape')
  onEscape() {
    this.showResults = false;
    this.userMenuOpen = false;
  }
}
