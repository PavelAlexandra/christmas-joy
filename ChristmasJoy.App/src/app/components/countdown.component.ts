import { Component, Input, OnDestroy, OnInit } from '@angular/core';
import { Subscription, interval, startWith } from 'rxjs';

interface TimeLeft { days: number; hours: number; minutes: number; seconds: number; }

@Component({
  standalone: false,
  selector: 'count-down',
  template: `
    @if (left) {
      <span class="countdown" role="timer" [attr.aria-label]="label">
        <b>{{ left.days }}</b>d <b>{{ pad(left.hours) }}</b>h <b>{{ pad(left.minutes) }}</b>m <b>{{ pad(left.seconds) }}</b>s
      </span>
    }
  `,
  styles: [`
    .countdown { font-variant-numeric: tabular-nums; white-space: nowrap; }
    b { font-weight: 700; }
  `]
})
export class CountdownComponent implements OnInit, OnDestroy {
  @Input() date: Date | string;
  left: TimeLeft | null = null;
  private subscription: Subscription;

  get label(): string {
    return this.left
      ? `${this.left.days} days ${this.left.hours} hours ${this.left.minutes} minutes left`
      : '';
  }

  ngOnInit() {
    const target = new Date(this.date).getTime();
    this.subscription = interval(1000).pipe(startWith(0)).subscribe(() => {
      const diff = Math.max(0, Math.floor((target - Date.now()) / 1000));
      this.left = {
        days: Math.floor(diff / 86400),
        hours: Math.floor(diff / 3600) % 24,
        minutes: Math.floor(diff / 60) % 60,
        seconds: diff % 60
      };
    });
  }

  pad(n: number): string {
    return n < 10 ? '0' + n : String(n);
  }

  ngOnDestroy(): void {
    this.subscription?.unsubscribe();
  }
}
