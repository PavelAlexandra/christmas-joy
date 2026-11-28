import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { forkJoin } from 'rxjs';

import { AuthService } from '../services/auth.service';
import { UsersService } from '../services/users.service';
import { CommentsService } from '../services/comments.service';
import { LoggedInUser } from '../models/LoggedInUser';
import { UserStatus } from '../models/UserStatus';
import { Comment } from '../models/Comment';
import { NEUTRAL_AVATAR, statusAvatar } from '../models/status-image';

@Component({
  standalone: false,
  selector: 'dashboard',
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.css']
})
export class DashboardComponent implements OnInit {
  currentUser: LoggedInUser;
  readonly avatar = statusAvatar;

  // countdowns
  christmasDate: Date;
  secretSantaDate: Date;

  // good / naughty lists
  goodUsers: UserStatus[] = [];
  naughtyUsers: UserStatus[] = [];
  isLoading = false;
  errorMessage = '';

  // header "draw your buddy" button
  canDraw = false;
  drawing = false;
  drawError = '';

  // recent feedback
  recentFeedback: Comment[] = [];
  usersStatusMap: { [id: number]: UserStatus } = {};
  feedbackLoading = false;
  feedbackError = '';

  constructor(private authSrv: AuthService,
              private userSrv: UsersService,
              private commentsSrv: CommentsService,
              private router: Router) { }

  /** Recent feedback card: everyone except admins who don't take part. */
  get takesPart(): boolean {
    return !!this.currentUser && (!this.currentUser.IsAdmin || this.currentUser.IsSecretSanta);
  }

  get isAdmin(): boolean {
    return !!this.currentUser?.IsAdmin;
  }

  get totalComments(): number {
    return [...this.goodUsers, ...this.naughtyUsers].reduce((sum, u) => sum + (u.noOfComments || 0), 0);
  }

  ngOnInit() {
    this.currentUser = this.authSrv.getCurrentUser();
    this.setEventDates();
    this.getUserStatuses();

    if (this.takesPart) {
      this.loadRecentFeedback();
      this.checkCanDraw();
    }
  }

  // ---------- draw your buddy (header button) ----------

  /** Shows the header button only to people in the draw who haven't drawn yet. */
  private checkCanDraw() {
    this.userSrv.getAllUserData(this.currentUser.Id).subscribe({
      next: data => {
        const info = data?.userInfo;
        this.canDraw = !!info && info.isSecretSanta !== false && !info.secretSantaForId;
      },
      error: () => this.canDraw = false
    });
  }

  /** Draws a buddy, then opens My Profile with the (otherwise collapsed) secret panel open. */
  drawBuddy() {
    this.drawing = true;
    this.drawError = '';
    this.userSrv.setSecretSanta(this.currentUser.Id).subscribe({
      next: () => {
        this.drawing = false;
        this.canDraw = false;
        this.router.navigate(['/profile', this.currentUser.Id], { fragment: 'secret-santa' });
      },
      error: error => {
        this.drawing = false;
        this.drawError = typeof error === 'string' ? error.trim() : 'Something went wrong. Please try again.';
      }
    });
  }

  private setEventDates() {
    const now = new Date();
    let year = now.getFullYear();
    // after Boxing Day, count down to next year's events
    if (now > new Date(year, 11, 26)) {
      year++;
    }
    this.christmasDate = new Date(year, 11, 25);
    this.secretSantaDate = new Date(year, 11, 18, 12, 0, 0); // 18 December, 12:00 (noon), local time
  }

  isPassed(date: Date): boolean {
    return date.valueOf() < Date.now();
  }

  getUserStatuses() {
    this.isLoading = true;
    this.userSrv.getAllUserStatuses().subscribe({
      next: response => {
        const all: UserStatus[] = (response && response.data) || [];
        this.naughtyUsers = all.filter(x => x.christmasStatus === 'grinch');
        this.goodUsers = all.filter(x => x.christmasStatus !== 'grinch');
        this.isLoading = false;
      },
      error: error => {
        this.errorMessage = error;
        this.isLoading = false;
      }
    });
  }

  openProfile(user: UserStatus) {
    this.router.navigate(['/profile', user.id]);
  }

  // ---------- recent feedback ----------

  loadRecentFeedback() {
    this.feedbackLoading = true;
    forkJoin({
      comments: this.commentsSrv.getComments(this.currentUser.Id, true),
      map: this.userSrv.getUsersStatusMap()
    }).subscribe({
      next: ({ comments, map }) => {
        this.usersStatusMap = (map && map.data) || {};
        const visible: Comment[] = ((comments && comments.data) || [])
          .filter((c: Comment) => !c.isPrivate || c.toUserId === this.currentUser.Id);
        this.recentFeedback = visible
          .sort((a, b) => new Date(b.commentDate).getTime() - new Date(a.commentDate).getTime())
          .slice(0, 3);
        this.feedbackLoading = false;
      },
      error: error => {
        this.feedbackError = error;
        this.feedbackLoading = false;
      }
    });
  }

  authorName(comment: Comment): string {
    if (comment.isAnonymous) {
      return 'Anonymous';
    }
    return this.usersStatusMap[comment.fromUserId]?.userName || 'A colleague';
  }

  authorAvatar(comment: Comment): string {
    return statusAvatar(comment.isAnonymous ? NEUTRAL_AVATAR : this.usersStatusMap[comment.fromUserId]?.christmasStatus);
  }
}
