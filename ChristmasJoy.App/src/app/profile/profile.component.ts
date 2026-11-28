import { Component, OnDestroy, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { Subscription } from 'rxjs';

import { AuthService } from '../services/auth.service';
import { UsersService } from '../services/users.service';
import { WishlistService } from '../services/wishlist.service';
import { UserData } from '../models/UserData';
import { WishListItem } from '../models/WishListItem';
import { UserStatus } from '../models/UserStatus';
import { statusAvatar, statusPortrait } from '../models/status-image';

const MAX_WISHLIST_ITEMS = 10;

@Component({
  standalone: false,
  selector: 'profile',
  templateUrl: './profile.component.html',
  styleUrls: ['./profile.component.css']
})
export class ProfileComponent implements OnInit, OnDestroy {
  private subscriptions = new Subscription();
  public currentUserId: number;
  public userId: number;
  public userData: UserData = null;
  public errorMessage = '';
  public isEditingWishlist = false;
  public isSantaPanelOpen = false;
  public loadingSanta = false;
  public statusPercentage = 0;
  public nextStatus: string = null;
  public isSavingWishList = false;
  public isLoadingUser = false;
  public wishlistError = '';
  /** Only affects phone widths (see .wishlist-card in the CSS); the list is always shown on larger screens. */
  public isWishlistOpen = false;
  private textBeforeEdit: string | null = null;
  readonly maxWishlistItems = MAX_WISHLIST_ITEMS;
  readonly avatar = statusAvatar;
  readonly portrait = statusPortrait;

  constructor(private authSrv: AuthService,
              private usersSrv: UsersService,
              private wishlistSrv: WishlistService,
              private route: ActivatedRoute) { }

  ngOnInit() {
    this.subscriptions.add(
      this.authSrv.authCurrentUser$.subscribe(user => {
        if (user) {
          this.currentUserId = user.Id;
        }
      }));

    this.subscriptions.add(
      this.route.params.subscribe(params => {
        const id = +params['id'];
        if (!id) {
          this.errorMessage = 'User profile not found.';
        } else {
          this.userId = id;
          this.getUserData();
        }
      }));
  }

  isSelfProfile() {
    return this.currentUserId == this.userId && !!this.userData;
  }

  getUserData() {
    this.isLoadingUser = true;
    this.usersSrv.getAllUserData(this.userId).subscribe({
      next: response => {
        this.isLoadingUser = false;
        if (response) {
          this.userData = response;
          const next = UserStatus.nextStatusData(this.userData.status.christmasStatus, this.userData.status.points);
          if (next) {
            this.nextStatus = next.Status;
            this.statusPercentage = Math.min(100, next.Percentage);
          }
          this.scrollToFragment();
        }
      },
      error: error => {
        this.errorMessage = error;
        this.isLoadingUser = false;
      }
    });
  }

  /** Deep links like /profile/3#feedback — scroll once the content is rendered. */
  private scrollToFragment() {
    const fragment = this.route.snapshot.fragment;
    if (fragment === 'wishlist') {
      this.isWishlistOpen = true;
    }
    if (fragment === 'secret-santa') {
      this.isSantaPanelOpen = true; // just drew from the home page: reveal the result
    }
    if (fragment) {
      setTimeout(() => document.getElementById(fragment)?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
    }
  }

  canEdit() {
    return this.isSelfProfile() && !this.isEditingWishlist;
  }

  canAdd() {
    return this.canEdit() && this.userData.wishList.length < MAX_WISHLIST_ITEMS;
  }

  addToWishlist() {
    const newItem = new WishListItem();
    newItem.id = 0;
    newItem.isEdited = true;
    newItem.item = '';
    newItem.userId = this.userId;
    this.isEditingWishlist = true;
    this.userData.wishList.push(newItem);
  }

  closewishlistedit(item: WishListItem, i: number) {
    item.isEdited = false;
    if (Number(item.id) === 0) {
      // was new so we have to remove it.
      this.userData.wishList.splice(i, 1);
    } else if (this.textBeforeEdit !== null) {
      item.item = this.textBeforeEdit;
    }
    this.textBeforeEdit = null;
    this.wishlistError = '';
    this.isEditingWishlist = false;
  }

  editwishlist(item: WishListItem) {
    this.textBeforeEdit = item.item;
    this.wishlistError = '';
    item.isEdited = true;
    this.isEditingWishlist = true;
  }

  deletewishlist(item: WishListItem, i: number) {
    this.isSavingWishList = true;
    this.wishlistError = '';
    this.wishlistSrv.deleteItem(item).subscribe({
      next: () => {
        this.userData.wishList.splice(i, 1);
        this.isSavingWishList = false;
      },
      error: error => {
        this.wishlistError = this.describeError(error, 'delete');
        this.isSavingWishList = false;
      }
    });
  }

  savewishlist(item: WishListItem) {
    if (!item.item || this.isSavingWishList) {
      return;
    }
    this.isSavingWishList = true;
    this.wishlistError = '';
    this.wishlistSrv.saveItem(item).subscribe({
      next: response => {
        if (response && response.id) {
          item.id = Number(response.id);
        }
        item.isEdited = false;
        this.textBeforeEdit = null;
        this.isEditingWishlist = false;
        this.isSavingWishList = false;
      },
      error: error => {
        this.wishlistError = this.describeError(error, 'save');
        this.isSavingWishList = false;
      }
    });
  }

  toggleWishlist() {
    this.isWishlistOpen = !this.isWishlistOpen;
  }

  private describeError(error: any, action: string): string {
    this.isWishlistOpen = true; // make sure the error inside the card is visible
    const detail = typeof error === 'string' ? error.trim() : '';
    return detail ? `Couldn't ${action} the item: ${detail}` : `Couldn't ${action} the item. Please try again.`;
  }

  generateSecretReceiver() {
    this.loadingSanta = true;
    this.usersSrv.setSecretSanta(this.userId).subscribe({
      next: response => {
        if (response) {
          this.userData.userInfo.secretSantaForId = response.receiverId;
          this.userData.userInfo.secretSantaFor = response.receiverName;
          this.isSantaPanelOpen = true;
        }
        this.loadingSanta = false;
      },
      error: error => {
        this.errorMessage = error;
        this.loadingSanta = false;
      }
    });
  }

  toggleSantaPanelOpen(): void {
    this.isSantaPanelOpen = !this.isSantaPanelOpen;
  }

  ngOnDestroy() {
    this.subscriptions.unsubscribe();
  }
}
