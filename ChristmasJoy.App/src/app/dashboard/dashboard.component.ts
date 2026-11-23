import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { forkJoin } from 'rxjs';

import { AuthService } from '../services/auth.service';
import { UsersService } from '../services/users.service';
import { CommentsService } from '../services/comments.service';
import { LoggedInUser } from '../models/LoggedInUser';
import { UserData } from '../models/UserData';
import { UserStatus } from '../models/UserStatus';
import { Comment } from '../models/Comment';
import { NEUTRAL_AVATAR, statusAvatar, statusPortrait } from '../models/status-image';

@Component({
  standalone: false,
  selector: 'dashboard',
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.css']
})
export class DashboardComponent implements OnInit {
  currentUser: LoggedInUser;
  readonly avatar = statusAvatar;
  readonly portrait = statusPortrait;
  readonly isTopStatus = UserStatus.isTopStatus;

  // countdowns
  christmasDate: Date;
  secretSantaDate: Date;

  // good / naughty lists
  goodUsers: UserStatus[] = [];
  naughtyUsers: UserStatus[] = [];
  isLoading = false;
  errorMessage = '';

  // secret santa buddy
  santaLoading = false;
  santaError = '';
  hasBuddy = false;
  buddy: UserData | null = null;
  buddyNext: { Status: string; Percentage: number } | null = null;
  drawingBuddy = false;

  // recent feedback
  recentFeedback: Comment[] = [];
  usersStatusMap: { [id: number]: UserStatus } = {};
  feedbackLoading = false;
  feedbackError = '';

  constructor(private authSrv: AuthService,
              private userSrv: UsersService,
              private commentsSrv: CommentsService,
              private router: Router) { }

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

    if (!this.isAdmin && this.currentUser) {
      this.loadSecretSanta();
      this.loadRecentFeedback();
    }
  }

  private setEventDates() {
    const now = new Date();
    let year = now.getFullYear();
    // after Boxing Day, count down to next year's events
    if (now > new Date(year, 11, 26)) {
      year++;
    }
    this.christmasDate = new Date(year, 11, 25);
    this.secretSantaDate = new Date(year, 11, 15, 19, 0, 0);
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

  // ---------- secret santa ----------

  loadSecretSanta() {
    this.santaLoading = true;
    this.userSrv.getAllUserData(this.currentUser.Id).subscribe({
      next: (data: UserData) => {
        const buddyId = data?.userInfo?.secretSantaForId;
        this.hasBuddy = !!buddyId;
        if (buddyId) {
          this.loadBuddy(buddyId);
        } else {
          this.santaLoading = false;
        }
      },
      error: error => {
        this.santaError = error;
        this.santaLoading = false;
      }
    });
  }

  private loadBuddy(buddyId: number) {
    this.santaLoading = true;
    this.userSrv.getAllUserData(buddyId).subscribe({
      next: (data: UserData) => {
        this.buddy = data;
        this.buddyNext = data?.status
          ? UserStatus.nextStatusData(data.status.christmasStatus, data.status.points)
          : null;
        this.santaLoading = false;
      },
      error: error => {
        this.santaError = error;
        this.santaLoading = false;
      }
    });
  }

  drawBuddy() {
    this.drawingBuddy = true;
    this.santaError = '';
    this.userSrv.setSecretSanta(this.currentUser.Id).subscribe({
      next: response => {
        this.drawingBuddy = false;
        if (response?.receiverId) {
          this.hasBuddy = true;
          this.loadBuddy(response.receiverId);
        }
      },
      error: error => {
        this.santaError = error;
        this.drawingBuddy = false;
      }
    });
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
