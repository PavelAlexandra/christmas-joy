import { Component, Input, OnDestroy, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';

import { AuthService } from '../services/auth.service';
import { Comment } from '../models/Comment';
import { CommentsService } from '../services/comments.service';
import { Subscription } from 'rxjs';
import { UserStatus } from  '../models/UserStatus';
import { UsersService } from '../services/users.service';
import { NEUTRAL_AVATAR, statusAvatar } from '../models/status-image';

@Component({
  standalone: false,
  selector: 'feedback-panel',
  templateUrl: './feedback.component.html',
  styleUrls: ['./feedback.component.css']
})
export class FeedbackComponent implements OnInit, OnDestroy {
    @Input() userId: number;
    public currentUserId: number;
    private userSubscription: Subscription;
    public userComments: Comment[];
    public usersStatusMap: any;
    public isPersonal: boolean = false;
    public errorMessage: string = '';
    public successMessage: string = '';
    public loadingComments: boolean = false;
    public loadingStatuses: boolean = false;
    public mySentComments: number = 0;
    public newComment: Comment;
    public isSavingComment: boolean= false;
    public isLikingComment: boolean = false;

  constructor(private authSrv: AuthService,
      private commService: CommentsService,
      public usersService: UsersService,
      private route: ActivatedRoute) {

   }

   ngOnInit() {
     this.getUsersStatusMap();
    this.userSubscription = this.authSrv.authCurrentUser$
    .subscribe(user => {
      if (user) {
        this.currentUserId = user.Id;
        this.isPersonal = (user.Id === this.userId);
      }
      this.getComments();
    });

    // came from a "Leave feedback" button (People page, header): open the message box right away
    if (this.route.snapshot.fragment === 'feedback' && this.canAddComment()) {
      this.addComment();
      setTimeout(() => document.getElementById('comment-text')?.focus({ preventScroll: true }), 400);
    }
   }

   /** Name of the person this panel belongs to (the recipient of new messages). */
   get recipientName(): string {
     return this.usersStatusMap?.[this.userId]?.userName || 'this colleague';
   }

   /** Plain-language explanation of who will see the message being written. */
   get visibilityHint(): string {
     if (!this.newComment) {
       return '';
     }
     const name = this.recipientName;
     if (this.newComment.isPrivate && this.newComment.isAnonymous) {
       return `Only ${name} will see this message, and not who wrote it.`;
     }
     if (this.newComment.isPrivate) {
       return `Only ${name} will see this message, signed with your name.`;
     }
     if (this.newComment.isAnonymous) {
       return 'Everyone can read this message, but your name stays hidden.';
     }
     return 'Everyone can read this message, signed with your name.';
   }

   getComments() {
     this.loadingComments = true;
     this.commService.getComments(this.userId, this.isPersonal)
     .subscribe(
       response => {
         if (response && response.data) {
            this.userComments = [];
            for (let comm of response.data){
              if (comm.fromUserId === this.currentUserId) {
                this.mySentComments++;
              }

              if (!comm.isPrivate || (comm.isPrivate && comm.toUserId === this.currentUserId)) {
                this.userComments.push(comm);
              }
            }
         }
         this.loadingComments = false;
       },
       error => {
         this.errorMessage = error;
         this.loadingComments = false;
       }
     );
   }

   addComment() {
    this.newComment = new Comment();
    this.newComment.content = '';
    this.newComment.fromUserId = this.currentUserId;
    this.newComment.likes = [];
    this.newComment.toUserId = this.userId;
    this.successMessage = '';
   }

   cancelCommentEdit() {
     this.newComment = null;
   }

   getUsersStatusMap() {
     this.loadingStatuses = true;
     this.usersService.getUsersStatusMap()
     .subscribe(
       response => {
         if (response && response.data) {
           this.usersStatusMap = response.data;
         }
         this.loadingStatuses = false;
       },
       error => {
         this.errorMessage = error;
         this.loadingStatuses = false;
       }
     );
   }

   getUserStatus(comment: Comment) {
     return statusAvatar(comment.isAnonymous ? NEUTRAL_AVATAR : this.usersStatusMap[comment.fromUserId]?.christmasStatus);
   }

   authorName(comment: Comment) {
     return this.usersStatusMap[comment.fromUserId]?.userName || 'A colleague';
   }

   ngOnDestroy() {
       this.userSubscription.unsubscribe();
   }

   isLoading() {
     return this.loadingComments || this.loadingStatuses;
   }

   likeComment(comment: Comment) {
     this.isLikingComment = true;
     this.commService.likeComment(this.currentUserId, comment.id)
     .subscribe(
       response => {
         this.isLikingComment = false;
         comment.likes.push(this.currentUserId);
        },
       error => {
         this.errorMessage = error;
         this.isLikingComment = false;
        }
     );
   }

   disableLike(comment: Comment) {
    if (this.isLikingComment || comment.likes.indexOf(this.currentUserId) !== -1) {
      return true;
    }
    if (this.currentUserId === comment.fromUserId) {
      return true;
    }

    return false;
   }


   canAddComment() {
      if (this.isPersonal || this.newComment) {
        return false;
      }

      return true;
   }

   saveComment() {
     this.isSavingComment = true;
     this.commService.saveItem(this.newComment)
     .subscribe(
       response => {
        if (response) {
          this.newComment.id = response.id;
          this.newComment.fromUserStatus = response.userStatus;
          this.newComment.commentDate = response.date;
          if (!this.userComments) {
            this.userComments = [];
          }
          if (!this.newComment.isPrivate) {
            this.userComments.unshift(this.newComment);
          } else {
            this.successMessage = `Your private message to ${this.recipientName} was sent. Only they can see it, so it won't show up in this list.`;
          }
          this.newComment = null;
          this.mySentComments++;
          this.isSavingComment = false;
        }
       },
       error => {
         this.errorMessage = error;
         this.isSavingComment = false;
       }
     );
   }
}
