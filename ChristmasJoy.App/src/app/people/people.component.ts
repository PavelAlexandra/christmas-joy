import { Component, OnDestroy, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { Subscription } from 'rxjs';

import { AuthService } from '../services/auth.service';
import { UsersService } from '../services/users.service';
import { UserStatus } from '../models/UserStatus';
import { statusAvatar } from '../models/status-image';

type Filter = 'all' | 'good' | 'naughty';

@Component({
  standalone: false,
  selector: 'people',
  templateUrl: './people.component.html',
  styleUrls: ['./people.component.css']
})
export class PeopleComponent implements OnInit, OnDestroy {
  people: UserStatus[] = [];
  query = '';
  filter: Filter = 'all';
  isLoading = false;
  errorMessage = '';
  currentUserId: number;
  readonly avatar = statusAvatar;

  private subscription: Subscription;

  constructor(private usersService: UsersService,
              private auth: AuthService,
              private route: ActivatedRoute,
              private router: Router) { }

  ngOnInit() {
    this.currentUserId = this.auth.getCurrentUser()?.Id;
    this.subscription = this.route.queryParamMap.subscribe(params => {
      const q = params.get('q') || '';
      // ignore the echo of our own URL update so typing isn't disturbed
      if (q !== this.query.trim()) {
        this.query = q;
      }
    });

    this.isLoading = true;
    this.usersService.getAllUserStatuses().subscribe({
      next: response => {
        this.people = ((response && response.data) || [])
          .slice()
          .sort((a: UserStatus, b: UserStatus) => (a.userName || '').localeCompare(b.userName || ''));
        this.isLoading = false;
      },
      error: error => {
        this.errorMessage = error;
        this.isLoading = false;
      }
    });
  }

  get filtered(): UserStatus[] {
    const q = this.query.trim().toLowerCase();
    return this.people.filter(p =>
      (!q || (p.userName || '').toLowerCase().includes(q)) &&
      (this.filter === 'all' ||
        (this.filter === 'naughty' ? p.christmasStatus === 'grinch' : p.christmasStatus !== 'grinch')));
  }

  setFilter(filter: Filter) {
    this.filter = filter;
  }

  onQueryChange() {
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { q: this.query.trim() || null },
      replaceUrl: true
    });
  }

  ngOnDestroy() {
    this.subscription?.unsubscribe();
  }
}
